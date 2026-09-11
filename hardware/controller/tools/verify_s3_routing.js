// Read-only S3-11 provenance. No KiCad invocation, CAD write, or 10A serialization exception.
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../../..');
const contract=require('./s3_routing_contract.js');
const contractFile=require.resolve('./s3_routing_contract.js');
const {parse,children}=require(path.join(root,'hardware/controller/tools/schematic_static.js'));
const child=(a,k)=>children(a,k)[0],val=(a,k)=>child(a,k)?.[1];
const net=a=>child(a,'net')?.at(-1)||'',uuid=a=>val(a,'uuid');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const seteq=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&eq([...a].sort(),[...b].sort());
const valid=p=>typeof p==='string'&&!path.isAbsolute(p)&&!/[\\:]/.test(p)&&!p.split('/').some(x=>!x||x==='.'||x==='..');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const finiteCount=n=>Number.isInteger(n)&&n>=0;
const CU=['F.Cu','In1.Cu','In2.Cu','B.Cu'];
const SWITCH=['/SW','PHASE_U','PHASE_V','PHASE_W'];
const POWER=[...SWITCH,'VMOT','VMOT_RAW','SPA','SPB','SPC'];
const CLOCK=['/OSC_IN','/OSC_OUT','Net-(U1-PF1)'];
const HSE_REFS=['Y1','C11','C12','R1'];
const GATE_REQUEST_IDS=['U','V','W'].flatMap(p=>[p+'_high_gate_local',p+'_low_gate_local',...['GH','GL','SH','SP','SN','PGND'].map(s=>p+'_'+s)]);
const ALLOWED=['C15','R201','R203','R204','TH501','R13','Q5','Q6','R205','R206','R209','C_BUS9','C_BUS10','F1','D_TVS1','U2','C21','D1','L1','FB1','C503','R507'];
const REPORTS=['placements','unroutedBase','plan','contract','drc','drcRun','nativeRunBindings','write','gatePlan','endpoints','criticalLayers','criticalRegression','powerBoundaries','inputPlan','inputAuditSource','inputKelvin','rules','appliedRules','stackupNative','stackupGuardTests','routingContacts','filterPlan','filterEndpoints','powerSaved','powerPlan','wIntegration'];
const TOOLS=['verifier','contract','writer','gateEndpoints','criticalLayers','powerBoundaries','inputKelvin','nativeRules','routingContacts'];
function rel(p){const r=path.relative(root,path.isAbsolute(p)?p:path.join(root,p)).split(path.sep).join('/');if(!valid(r))throw Error('Outside repository or invalid path: '+p);return r;}
function padLayers(p){const l=child(p,'layers')?.slice(1)||[];return l.includes('*.Cu')?CU:l.filter(x=>CU.includes(x));}
function boardObjects(ast){
 const pads=children(ast,'footprint').flatMap(f=>children(f,'pad').map(p=>({kind:'pad',uuid:uuid(p),ref:children(f,'property').find(x=>x[1]==='Reference')?.[2],pin:p[1],net:net(p),layers:padLayers(p)})));
 const c=contract.readCopper(ast),routes=[...c.segments.map(s=>({...s,kind:'track',layers:[s.layer]})),...c.vias.map(v=>({...v,kind:'via'}))];
 return {pads,routes,copper:c};
}
function exactLiteralPattern(s){const special=new Set('()[]{}?*+-|^$\\.&~# \t\n\r\v\f');return '^'+[...s].map(c=>c==='{'?'\\x7b':c==='}'?'\\x7d':special.has(c)?'\\'+c:c).join('')+'$';}
function verify(options={}){
 const checks=[],errors=[],seen=new Map();let counts=null,remaining=null,gateBranches=null;
 const check=(ok,id)=>{checks.push({id,pass:!!ok});if(!ok)errors.push(id);return !!ok;};
 const demand=(ok,id)=>{if(!check(ok,id))throw Error(id);};
 const raw=p=>{demand(valid(p),'validPath:'+p);return fs.readFileSync(path.join(root,p));};
 const remember=(p,want)=>{const b=raw(p),s=hash(b);demand(/^[a-f0-9]{64}$/.test(want)&&s===want,'pinnedHash:'+p);seen.set(p,s);return b;};
 let names;
 const get=p=>{demand(names.has(p),'requiredPinnedInput:'+p);return raw(p);};
 const sha=p=>hash(get(p));
 const read=p=>JSON.parse(get(p).toString('utf8').replace(/^\uFEFF/,''));
 try{
  const evidence=rel(options.evidence||'hardware/controller/verification/s3/S3_AUDIT_EVIDENCE.json');
  const eb=raw(evidence),e=JSON.parse(eb.toString('utf8').replace(/^\uFEFF/,''));seen.set(evidence,hash(eb));
  demand(e.schemaVersion===2&&e.revision==='S3-DRAFT-11'&&e.phase==='PARTIAL_ROUTING_REVIEW_RECORDED','final11ManifestRequired');
  for(const k of ['qualified','routingComplete','fabricationReady','noiseQualified','currentCapacityQualified'])demand(e[k]===false,'unfinishedBoundary:'+k);
  demand(e.projectSerialization===undefined||e.projectSerialization===null,'noInheritedProjectSerializationException');
  demand(Array.isArray(e.limitations)&&e.limitations.length>0&&e.limitations.every(x=>typeof x==='string'&&x.trim()),'explicitLimitations');
  demand(Array.isArray(e.inputs)&&e.inputs.length>0,'nonemptyPinnedInputs');names=new Set();
  for(const f of e.inputs){demand(f&&valid(f.path)&&!names.has(f.path),'uniquePinnedInput:'+f?.path);names.add(f.path);remember(f.path,f.sha256);}
  demand(Array.isArray(e.preservedInputs)&&e.preservedInputs.length>0,'preservedOriginalInputsRequired');
  for(const f of e.preservedInputs)remember(f.path,f.sha256);
  for(const k of REPORTS)demand(valid(e.reports?.[k])&&names.has(e.reports[k]),'requiredReport:'+k);
  for(const k of TOOLS)demand(valid(e.tools?.[k])&&names.has(e.tools[k]),'requiredTool:'+k);
  demand(rel(__filename)===e.tools.verifier&&rel(contractFile)===e.tools.contract,'executingPinnedVerifierAndContract');
  for(const p of [e.source.board,e.source.project,e.candidate.board,e.candidate.project,e.candidate.rules])get(p);
  const pcb=e.candidate.board,pro=e.candidate.project,dru=e.candidate.rules,bsha=sha(pcb),psha=sha(pro),dsha=sha(dru),r=e.reports;
  demand(bsha===e.candidate.sha256,'candidateIdentity');
  const ast=parse(get(pcb).toString('utf8')),actual=boardObjects(ast),project=read(pro),oldProject=read(e.source.project);
  const plan=read(r.plan),gate=read(r.gatePlan),input=read(r.inputPlan);
  const o={source:path.join(root,e.source.board),board:path.join(root,pcb),project:path.join(root,pro),placements:path.join(root,r.placements),plan:path.join(root,r.plan)};
  const c=contract.audit(o);demand(c.pass&&c.sourceFilesUnchanged,'liveCADPlacementAndCopperContract');
  counts=c.counts;demand(seteq(c.allowedMovedReferences,ALLOWED)&&seteq(e.allowedMovedReferences,ALLOWED),'exact22AuthorizedReferences');
  for(const k of Object.keys(counts))demand(finiteCount(e.counts?.[k])&&counts[k]===e.counts[k],'dynamicBoardCount:'+k);
  demand(counts.zones===0&&plan.qualified===false,'noZonesOrQualificationClaim');
  const recorded=read(r.contract);demand(recorded.pass&&recorded.selfTest?.passed===13&&recorded.selfTest.failed===0,'recorded13MutationChecks');
  for(const [k,p]of Object.entries({source:e.source.board,board:pcb,project:pro,placements:r.placements,plan:r.plan}))demand(recorded.inputs?.[k]?.sha256===sha(p),'recordedContractBinding:'+k);
  demand(eq(recorded.checks,c.checks)&&eq(recorded.counts,c.counts)&&eq(recorded.warnings,c.warnings),'recordedContractMatchesLiveAudit');
  if(options.selfTest){const t=contract.selfTest(o);demand(t.passed===13&&t.failed===0,'live13MutationChecks');}
  demand(plan.sourceSha256===sha(r.unroutedBase),'finalPlanUnroutedSourceBinding');
  const wr=read(r.write);demand(wr.outputSha256===bsha&&wr.projectSha256===psha&&wr.planSha256===sha(r.plan)&&wr.sourceSha256===sha(r.unroutedBase),'writerExactFinalByteBindings');
  demand(rel(wr.output)===pcb&&rel(wr.source)===r.unroutedBase&&wr.sourceUnchanged&&wr.projectUnchanged,'writerInputOutputPathsAndUnchangedFiles');
  demand(Array.isArray(wr.geometryViolations)&&wr.geometryViolations.length===0&&wr.trackNetReloadVerified&&wr.footprintPadNetContractPreserved,'writerGeometryAndReloadedNets');
  demand(wr.newTracks===counts.segments&&wr.newVias===counts.vias&&wr.tracksAfter===counts.segments+counts.vias&&wr.zonesAfter===0,'writerDynamicCounts');
  const layerNames=new Map(child(ast,'layers').slice(1).map(x=>[Number(x[0]),x[1]]));
  const byUuid=new Map([...actual.pads,...actual.routes].map(x=>[x.uuid,x]));
  demand(byUuid.size===actual.pads.length+actual.routes.length,'uniqueAllCopperObjectUuids');
  demand(Array.isArray(wr.trackContracts)&&seteq(wr.trackContracts.map(x=>x[0]),actual.routes.map(x=>x.uuid)),'writerEnumeratesAllSavedCopper');
  for(const row of wr.trackContracts){const a=byUuid.get(row[0]);if(row[6]===null)demand(a.kind==='track'&&eq(contract.segmentKey(a),contract.segmentKey({net:row[1],layer:layerNames.get(row[2]),start:row[3],end:row[4],width:row[5]})),'writerTrackTuple:'+row[0]);else demand(a.kind==='via'&&eq(contract.viaKey(a),contract.viaKey({net:row[1],at:row[3],diameter:row[5],drill:row[6]})),'writerViaTuple:'+row[0]);}

  const d=read(r.drc),run=read(r.drcRun),types={};
  demand(Array.isArray(d.violations)&&Array.isArray(d.unconnected_items)&&Array.isArray(d.schematic_parity),'nativeDrcArrays');
  for(const v of d.violations)types[v.type]=(types[v.type]||0)+1;
  remaining={violations:d.violations.length,unconnected:d.unconnected_items.length,parity:d.schematic_parity.length,byType:types};
  for(const k of ['violations','unconnected','parity'])demand(finiteCount(e.remaining?.[k])&&remaining[k]===e.remaining[k],'dynamicRemaining:'+k);
  demand(eq(Object.entries(types).sort(),Object.entries(e.remaining.byType||{}).sort())&&remaining.parity===0,'exactDrcTypesAndZeroParity');
  demand(!['clearance','shorting_items','courtyards_overlap','copper_edge_clearance','track_dangling','via_dangling'].some(t=>types[t]),'noCopperShortCourtyardEdgeDanglingViolation');
  const exitExpected=remaining.violations||remaining.unconnected||remaining.parity?5:0;
  demand(run.action==='DRC'&&run.actualExitCode===exitExpected&&run.stderr===''&&!run.timedOut&&run.sourceUnchanged&&run.outputPresent,'actualNativeDrcCompletion');
  demand(rel(run.source)===pcb&&rel(run.output)===r.drc&&run.sourceSha256Before.toLowerCase()===bsha&&run.sourceSha256After.toLowerCase()===bsha,'nativeDrcFinalBoardBinding');
  demand(['--severity-all','--schematic-parity','--exit-code-violations'].every(x=>run.arguments?.includes(x)),'nativeDrcRequiredChecksEnabled');
  const nb=read(r.nativeRunBindings),expectedFiles=[pcb,pro,dru].map(p=>({path:p,sha256:sha(p)})).sort((a,b)=>a.path.localeCompare(b.path));
  const order=a=>[...a].sort((x,y)=>x.path.localeCompare(y.path));
  demand(nb.schemaVersion===1&&nb.capturedAroundNativeRun===true&&nb.filesUnchanged===true&&nb.qualified===false,'nativeRunSnapshotRecorded');
  demand(eq(order(nb.candidateFilesBefore),expectedFiles)&&eq(order(nb.candidateFilesAfter),expectedFiles),'nativeDrcExactPcbProjectRulesBeforeAfter');
  demand(nb.drcReport.path===r.drc&&nb.drcReport.sha256===sha(r.drc)&&nb.drcRunReport.path===r.drcRun&&nb.drcRunReport.sha256===sha(r.drcRun),'nativeRunReportOutputBindings');

  const applied=read(r.appliedRules),rules=read(r.rules),assignments=applied.assignments;
  demand(applied.pass&&applied.appliedToNewProject&&applied.fabricationQualified===false,'reviewedAppliedRules');
  const padNets=[...new Set(actual.pads.map(p=>p.net).filter(Boolean))];
  demand(assignments.length===110&&seteq(assignments.map(a=>a.net),padNets)&&Object.keys(applied.classes).length===17,'exact110Net17ClassRuleContract');
  demand(eq(project.board.design_settings.rules,applied.constraints)&&dsha===applied.druSha256,'fullRuleMinimaAndCustomRulesPreserved');
  for(const k of ['drc_exclusions','rule_severities'])demand(eq(project.board.design_settings[k],oldProject.board.design_settings[k]),'originalSeverityAndExclusions:'+k);
  const classes=project.net_settings.classes;
  demand(classes.length===18&&new Set(classes.map(x=>x.name)).size===18,'allUniqueProjectClassDefinitions');
  for(const [name,definition]of Object.entries(applied.classes))demand(eq(classes.find(x=>x.name===name),definition),'completeClassDefinition:'+name);
  demand(eq(classes.find(x=>x.name==='Default'),oldProject.net_settings.classes.find(x=>x.name==='Default')),'originalDefaultClassPreserved');
  demand(eq(project.net_settings.netclass_patterns,assignments.map(a=>({netclass:a.class,pattern:exactLiteralPattern(a.net)}))),'allExactAnchoredPatternsAndOrder');
  demand(project.net_settings.netclass_assignments===null||(project.net_settings.netclass_assignments&&typeof project.net_settings.netclass_assignments==='object'&&!Array.isArray(project.net_settings.netclass_assignments)&&Object.keys(project.net_settings.netclass_assignments).length===0),'noLegacyNetAssignments');
  demand(rules.pass&&rules.projectLoaded&&rules.sourceUnchanged&&rules.nativeNetCount===110&&rules.expectedNetCount===110&&rules.nativeClassCount===17,'newNativeRulesLoaded');
  demand(rules.inputHashes['stm32G474.kicad_pcb']===bsha&&rules.inputHashes['stm32G474.kicad_pro']===psha,'newNativeRulesFinalPcbProjectHashes');
  demand(rules.toolSha256===sha(e.tools.nativeRules)&&rules.assignmentRecordSha256===sha(r.appliedRules)&&rel(rules.assignmentRecord)===r.appliedRules&&rules.qualified===false,'newNativeRulesToolAndAssignmentRecordBinding');
  demand(rules.missingNets.length===0&&rules.mismatches.length===0&&rules.negativeProbeFailures.length===0&&rules.negativeProbeCount===2*assignments.length&&seteq(rules.rows.map(x=>x.net),padNets),'completeNativeRulesAndNegativeProbes');
  for(const a of assignments){const row=rules.rows.find(x=>x.net===a.net),cls=applied.classes[a.class];demand(row.effectiveClass===a.class&&row.directSettingsClass===a.class&&[['widthMM','track_width'],['clearanceMM','clearance'],['viaDiameterMM','via_diameter'],['viaDrillMM','via_drill']].every(([k,v])=>Math.abs(row[k]-cls[v])<1e-6),'nativeClassValues:'+a.net);}

  const stackup=child(child(ast,'setup'),'stackup'),stack=read(r.stackupNative);
  demand(stack&&stack.pass&&typeof stack.roundtripStackup==='string'&&eq(stackup,parse(stack.roundtripStackup)),'actualStackupEqualsReviewedNativeRecord');
  demand(wr.stackupGuard?.sourceNativeHasStackup&&wr.stackupGuard.savedNativeHasStackup&&wr.stackupGuard.serializedLayerContractPreserved,'writerNativeStackupPreserved');
  demand(wr.stackupGuard.contract.nominalThicknessMM===1.6&&wr.stackupGuard.contract.layers.length===7,'reviewedFourCopperLayerStackup');
  const hist=e.historicalToolTests;demand(hist?.historicalOnly===true,'historicalToolTestsExplicitScope');
  const sg=read(r.stackupGuardTests),ct=read(r.criticalRegression);
  demand(sg.pass&&sg.qualified===false&&sg.toolSha256===sha(e.tools.writer)&&sg.regressionSummary.passed===11&&sg.regressionSummary.failed===0&&sg.regressionChecks.length===11&&sg.regressionChecks.every(x=>x.pass),'preservedWriterGuard11TestsSameTool');
  demand(sg.sourceBase10aSha256===sha(hist.stackupPositiveSource)&&sg.actualMissingStackupCliProbe.expectedSourceSha256===sha(hist.stackupMissingSource),'historicalStackupTestSourcesPreserved');
  demand(sg.actualMissingStackupCliProbe.pass&&sg.actualMissingStackupCliProbe.actualExitCode===1&&!sg.actualMissingStackupCliProbe.outputCreated&&!sg.actualMissingStackupCliProbe.reportCreated,'historicalMissingStackupRejectedBeforeWrite');
  demand(ct.pass&&ct.qualified===false&&ct.checks.length===9&&ct.checks.every(x=>x.pass)&&ct.scriptSha256===sha(e.tools.criticalLayers)&&ct.sourceSha256===sha(hist.criticalSource),'preservedCritical9TestsSameToolAndHistoricalSource');

  const ep=read(r.endpoints);demand(Array.isArray(gate.connections)&&new Set(gate.connections.map(x=>x.id)).size===gate.connections.length&&seteq(gate.connections.map(x=>x.id),GATE_REQUEST_IDS),'preservedCompleteGateRequestScope');
  const connected=gate.connections.filter(x=>x.status==='proposed').map(x=>x.id),deferred=gate.connections.filter(x=>x.status!=='proposed').map(x=>x.id);
  gateBranches={requested:gate.connections.length,connected:connected.length,deferred};
  demand(gate.qualified===false&&ep.pass&&ep.qualified===false&&ep.candidateSha256===bsha&&ep.planSha256===sha(r.gatePlan)&&ep.auditToolSha256===sha(e.tools.gateEndpoints),'freshGateEndpointNativeReport');
  demand(rel(ep.candidate)===pcb&&rel(ep.auditTool)===e.tools.gateEndpoints&&ep.sourceSha256===gate.sourceSha256&&sha(rel(gate.source))===gate.sourceSha256&&rel(ep.source)===rel(gate.source),'gateDefinitionSourceAndToolBinding');
  demand(ep.endpointRequestsChecked===gate.connections.length&&ep.nativeTapPointTests===gate.connections.length*4&&ep.claimedConnectedBranches===connected.length&&ep.provenPhysicallyContinuousBranches===connected.length,'dynamicGateRequestsAndNativeContinuity');
  demand(seteq(ep.intentionallyUnroutedBranches,deferred)&&seteq(ep.results.filter(x=>x.copperConnectionClaimed).map(x=>x.id),connected),'exactConnectedAndDeferredGateBranches');
  const memberCount=(gate.segments||[]).filter(x=>connected.includes(x.connection)).length+(gate.vias||[]).filter(x=>connected.includes(x.connection)).length;
  demand((gate.segments||[]).concat(gate.vias||[]).every(x=>connected.includes(x.connection)),'onlyProposedGateBranchesHaveCopper');
  const bind=ep.finalBinding;
  demand(bind.sourceOutputAndPlanHashesMatch&&bind.writerSourceBytesVerified&&bind.routingPlanSha256===sha(r.plan)&&bind.writerReportSha256===sha(r.write)&&bind.writerSourceSha256===sha(r.unroutedBase)&&bind.gatePlanMembershipChecks===memberCount&&bind.gatePlanMembershipChecksPassed===memberCount,'gateFullPlanWriterSourceMembership');
  demand(bind.branchDefinitionSourceSha256===gate.sourceSha256,'gateMembershipDefinitionSourceHash');
  demand(e.implemented?.gateKelvinContinuousBranches===connected.length&&seteq(e.implemented.gateKelvinUnroutedBranches,deferred),'manifestDynamicGateCounts');
  const taggedPlanVias=plan.vias.filter(x=>x.kelvinIsolation===true),taggedSaved=wr.kelvinIsolationRequired.filter(x=>x.kind==='via');
  demand(taggedSaved.length===taggedPlanVias.length&&seteq(taggedSaved.map(x=>x.uuid),ep.actualKelvinIsolationVias.map(x=>x.actualUuid)),'dynamicActualKelvinViaIdentity');
  demand(wr.kelvinIsolationRequired.every(x=>x.planeExclusionImplemented===false)&&counts.zones===0,'planeIsolationRemainsExplicitlyUnimplemented');

  const critical=read(r.criticalLayers),hseTracks=actual.routes.filter(x=>x.kind==='track'&&x.layer==='F.Cu'&&CLOCK.includes(x.net));
  const hsePads=actual.pads.filter(x=>x.ref==='U1'&&['5','6'].includes(x.pin)),swRoutes=actual.routes.filter(x=>SWITCH.includes(x.net)),swPads=actual.pads.filter(x=>SWITCH.includes(x.net));
  demand(critical.pass&&critical.qualified===false&&critical.boardUnchanged&&rel(critical.board)===pcb&&critical.expectedSha256===bsha&&critical.boardSha256Before===bsha&&critical.boardSha256After===bsha,'freshNativeHseProjectionBinding');
  demand(critical.failures.length===0&&critical.routeOverlaps.length===0&&critical.padOverlaps.length===0&&critical.watchedZonesUnsupported.length===0,'zeroHseProjectionOverlaps');
  demand(seteq(critical.scope.targetCourtyards,HSE_REFS)&&seteq(critical.frontCourtyards.map(x=>x.reference),HSE_REFS)&&critical.scope.targetLayer==='F.Cu'&&seteq(critical.scope.testedOtherCopperLayers,CU.filter(x=>x!=='F.Cu')),'allHseCourtyardsAndOtherLayers');
  demand(critical.counts.criticalCourtyards===HSE_REFS.length,'dynamicHseCourtyardCount');
  demand(seteq(critical.scope.targetLocalTraceNets,CLOCK)&&seteq(critical.scope.watchedCopperNets,SWITCH)&&critical.scope.projectionClearanceMM===0,'exactHseProjectionScope');
  for(const [key,objects]of [['frontHseTraces',hseTracks],['frontHsePads',hsePads],['watchedRoutes',swRoutes],['watchedPads',swPads]])demand(seteq(critical[key].map(x=>x.uuid),objects.map(x=>x.uuid))&&critical.counts[key]===objects.length,'dynamicHseObjectCoverage:'+key);
  for(const row of [...critical.watchedRoutes,...critical.watchedPads]){const object=byUuid.get(row.uuid),layers=object.kind==='via'?CU:object.layers;demand(row.net===object.net&&seteq(row.testedLayers,layers.filter(x=>x!=='F.Cu')),'actualHseProjectionLayers:'+row.uuid);}
  demand(hsePads.length===2&&hsePads.find(x=>x.pin==='5')?.net==='/OSC_IN'&&hsePads.find(x=>x.pin==='6')?.net==='Net-(U1-PF1)','actualU1ClockPadIdentities');

  const boundary=read(r.powerBoundaries),powerObjects=[...actual.pads,...actual.routes].filter(x=>POWER.includes(x.net));
  demand(boundary.passGeometry&&boundary.qualified===false&&boundary.sourceUnchanged&&rel(boundary.board)===pcb&&boundary.boardSha256Before===bsha&&boundary.boardSha256After===bsha,'freshFullPowerBoundaryNativeAudit');
  demand(seteq(boundary.scope.encoderWatchedNets,POWER)&&seteq(boundary.scope.hseWatchedNets,SWITCH)&&seteq(boundary.scope.copperLayers,CU)&&eq(boundary.scope.encoderSquareMM,[[94,94],[106,106]])&&boundary.scope.allInheritedPadsIncluded===true&&boundary.scope.clearanceMM===0,'fullPowerPadAndRouteScope');
  demand(boundary.scope.hseCourtyards===HSE_REFS.length&&boundary.scope.hseTraces===hseTracks.length&&boundary.scope.hseClockPads===hsePads.length,'fullPowerHseTargets');
  demand(seteq(boundary.checkedObjects.map(x=>x.uuid),powerObjects.map(x=>x.uuid))&&boundary.checkedObjects.every(x=>byUuid.get(x.uuid)?.net===x.net&&byUuid.get(x.uuid)?.kind===x.kind),'allActualPowerObjectsEnumerated');
  demand(boundary.counts.checkedPads===powerObjects.filter(x=>x.kind==='pad').length&&boundary.counts.checkedRoutes===powerObjects.filter(x=>x.kind!=='pad').length,'dynamicFullPowerPadRouteCounts');
  demand(boundary.encoderOverlaps.length===0&&boundary.hseOverlaps.length===0&&boundary.unsupportedZones.length===0,'noUnacceptedFullPowerBoundaryOverlaps');
  // Any optional Kelvin exception is validated below; absent final exception data cannot pass a warning.
  const exemptions=boundary.encoderExemptions||[];
  demand(Array.isArray(exemptions)&&new Set(exemptions.map(x=>x.uuid)).size===exemptions.length,'uniqueNativeEncoderExemptions');
  demand(boundary.schema==='power-pad-route-reservation-v2'&&boundary.gatePlanSha256===sha(r.gatePlan)&&boundary.writerReportSha256===sha(r.write)&&boundary.mergedPlanSha256===sha(r.plan),'encoderScopeBoundToFinalGateAndWriter');
  const xp=boundary.exemptionProvenance;
  demand(xp?.enabled===true&&xp.verified===true&&xp.nativeSavedCopperMatchesAllWriterContracts===true&&xp.mergedPlanMatchesAllNativeCopper===true&&xp.uniqueExactMergedMembership===true&&xp.sameNetIntermediateMergeReviewed===false,'nativeExemptionProvenanceAndElectricalBoundary');
  demand(xp.gatePlanSha256===sha(r.gatePlan)&&xp.writerReportSha256===sha(r.write)&&xp.mergedPlanSha256===sha(r.plan)&&xp.writerSourceSha256===sha(r.unroutedBase)&&xp.gateSourceSha256===gate.sourceSha256,'exemptionFinalPlanSourceHashes');
  demand(rel(xp.gatePlan)===r.gatePlan&&rel(xp.writerReport)===r.write&&rel(xp.mergedPlan)===r.plan&&rel(xp.writerSource)===r.unroutedBase&&rel(xp.gateSource)===rel(gate.source),'exemptionFinalInputPaths');
  demand(xp.matchedObjects===exemptions.length&&boundary.counts.encoderExemptObjects===exemptions.length&&boundary.counts.encoderExemptOverlappingObjects===boundary.encoderExemptOverlaps.length,'exactExemptionCounts');
  demand(boundary.encoderExemptOverlaps.every(x=>exemptions.some(e=>e.uuid===x.source.uuid&&e.net===x.source.net&&e.kind===x.source.kind)),'onlyListedExemptionsMayOverlapEncoder');
  const positive=gate.connections.filter(x=>x.status==='proposed'&&x.kind==='Kelvin_positive');
  demand(seteq(xp.matchedBranches.map(x=>x.connection),positive.map(x=>x.id)),'allAndOnlyProposedPositiveKelvinBranchesClassified');
  for(const b of xp.matchedBranches){const g=positive.find(x=>x.id===b.connection),expected={SPA:['11','R207'],SPB:['14','R208'],SPC:['21','R209']}[g?.net];demand(expected&&b.nativeEndpointContactVerified&&b.allBranchObjectsConnected&&b.memberCount===exemptions.filter(x=>x.connection===b.connection).length&&eq(b.sourceEndpoint,g.from)&&eq(b.targetEndpoint,g.to)&&g.from.ref==='U2'&&g.from.pin===expected[0]&&g.to.ref===expected[1]&&g.to.pin==='1','positiveKelvinNativeDriverAndShuntEndpoints:'+b.connection);}
  for(const ex of exemptions){
   const a=byUuid.get(ex.uuid),isVia=a?.kind==='via',members=(isVia?gate.vias:gate.segments||[]).filter(x=>x.name===ex.gatePlanMemberName&&x.connection===ex.connection);
   demand(a&&['track','via'].includes(a.kind)&&a.kind===ex.kind&&['SPA','SPB','SPC'].includes(a.net)&&ex.net===a.net&&ex.reason==='verified_kelvin_positive'&&members.length===1,'onlyExplicitKelvinPositiveCopperExemption:'+ex.uuid);
   const member=members[0],connection=gate.connections.find(x=>x.id===ex.connection),branch=(gate.segments||[]).filter(x=>x.connection===ex.connection);
   demand(member.kind==='Kelvin_positive'&&connection?.kind==='Kelvin_positive'&&branch.length>0&&branch.every(x=>x.kind==='Kelvin_positive'&&Math.abs(x.width-.2)<1e-9)&&member.net===a.net&&connected.includes(member.connection),'exemptOnlyVerifiedPositive020Branch:'+ex.uuid);
   if(isVia)demand(Math.abs(a.diameter-.6)<1e-9&&Math.abs(a.drill-.3)<1e-9&&seteq(a.layers,['F.Cu','B.Cu'])&&eq(contract.viaKey(member),contract.viaKey(a)),'exemptPositiveViaExact060030Through:'+ex.uuid);
   else demand(Math.abs(a.width-.2)<1e-9&&eq(contract.segmentKey(member),contract.segmentKey(a)),'exemptPositiveTrackExactGeometry:'+ex.uuid);
  }
  for(const w of c.warnings){const member=(w.kind==='segment'?plan.segments:plan.vias)[w.index],via=w.kind==='via';const matches=actual.routes.filter(x=>x.kind===(via?'via':'track')&&eq(via?contract.viaKey(x):contract.segmentKey(x),via?contract.viaKey(member):contract.segmentKey(member)));demand(matches.length>0&&matches.every(x=>exemptions.some(e=>e.uuid===x.uuid)),'onlyNativeVerifiedKelvinPositiveContractWarning:'+w.name);}

  const ik=read(r.inputKelvin);demand(ik.scopeChecksPass&&ik.qualified===false&&ik.filesUnchanged&&ik.auditToolSha256===sha(e.tools.inputKelvin),'freshInputKelvinContactAudit');
  demand(rel(ik.candidate)===pcb&&rel(ik.source)===r.inputAuditSource,'inputKelvinSourceAndCandidatePaths');
  const inputHashes=new Map(Object.entries(ik.inputHashes).map(([p,s])=>[rel(p),s]));
  for(const p of [pcb,r.inputAuditSource,r.inputPlan,r.gatePlan,r.drc])demand(inputHashes.get(p)===sha(p),'inputKelvinExactReportBinding:'+p);
  demand(input.sourceSha256===sha(r.inputAuditSource)&&ik.matchedNewCopper===(input.segments||[]).length+(input.vias||[]).length&&ik.missingOrAmbiguous.length===0&&ik.missingOrAmbiguousGateGnd.length===0,'allPlannedInputCopperActuallyMatched');
  demand(ik.newGndToExistingGateGndContacts.length===0,'noInputGndToGateKelvinIntermediateContact');
  const gateGnd=(gate.segments||[]).concat(gate.vias||[]).filter(x=>x.net==='GND');
  demand(ik.gateGndCopperItemsChecked===gateGnd.length,'allGateGndMembersCheckedAgainstInput');

  const filter=read(r.filterPlan),fe=read(r.filterEndpoints),filterIds=['NTC_filter_input11','ADC_NTC_filtered11'];
  demand(filter.qualified===false&&seteq(filter.connections.map(x=>x.id),filterIds)&&filter.connections.every(x=>x.status==='proposed'),'exactTwoRestoredFilterRequests');
  demand(filter.sourceSha256===sha(r.unroutedBase)&&rel(filter.source)===r.unroutedBase,'filterFinalSourceBinding');
  demand(fe.pass&&fe.qualified===false&&fe.errors.length===0&&fe.sourceUnchanged&&fe.candidateUnchanged&&fe.candidateSha256===bsha&&fe.sourceSha256===filter.sourceSha256&&fe.planSha256===sha(r.filterPlan)&&fe.auditToolSha256===sha(e.tools.gateEndpoints),'freshTwoFilterEndpointReport');
  demand(rel(fe.candidate)===pcb&&rel(fe.source)===r.unroutedBase&&rel(fe.plan)===r.filterPlan&&fe.endpointRequestsChecked===2&&fe.nativeTapPointTests===8&&fe.claimedConnectedBranches===2&&fe.provenPhysicallyContinuousBranches===2&&fe.intentionallyUnroutedBranches.length===0,'filterRequestAndPhysicalContinuityCounts');
  const fm=filter.segments.length+filter.vias.length,fb=fe.finalBinding;
  demand(fb.sourceOutputAndPlanHashesMatch&&fb.writerSourceBytesVerified&&fb.routingPlanSha256===sha(r.plan)&&fb.writerReportSha256===sha(r.write)&&fb.writerSourceSha256===sha(r.unroutedBase)&&fb.branchDefinitionSourceSha256===filter.sourceSha256&&fb.gatePlanMembershipChecks===fm&&fb.gatePlanMembershipChecksPassed===fm,'filterFullPlanAndWriterBindings');
  demand(seteq(fe.results.map(x=>x.id),filterIds)&&fe.results.every(x=>x.copperConnectionClaimed&&x.nativeCopperPathFromAssignedPadToAssignedPad&&x.everyBranchCopperItemConnectedToFromPad),'allRestoredFilterBranchesNativeContinuous');

  const contacts=read(r.routingContacts);
  demand(contacts.pass&&contacts.qualified===false&&contacts.errors.length===0&&contacts.allInputsUnchanged&&contacts.candidateSha256===bsha&&rel(contacts.candidate)===pcb&&contacts.toolSha256===sha(e.tools.routingContacts)&&rel(contacts.tool)===e.tools.routingContacts,'freshSameNetContactAudit');
  for(const [key,p]of Object.entries({candidate:pcb,'gate-plan':r.gatePlan,'routing-plan':r.plan,'filter-plan':r.filterPlan,tool:e.tools.routingContacts})){const row=contacts.inputs[key];demand(rel(row.path)===p&&row.sha256Before===sha(p)&&row.sha256After===sha(p),'sameNetContactRequiredInput:'+key);}
  for(const [key,row]of Object.entries(contacts.inputs))demand(row.sha256Before===sha(rel(row.path))&&row.sha256After===row.sha256Before,'sameNetContactAllInputHashes:'+key);
  demand(contacts.plannedNativeCopperMatched===counts.segments+counts.vias&&contacts.eachNativeObjectChecked===true&&contacts.duplicateCopper.length===0&&contacts.gateFilterMembershipChecks===memberCount+fm,'sameNetAuditFullSavedCopperCoverage');
  demand(contacts.sameNetIsolationPass===true&&contacts.unexpectedSameNetContacts.length===0,'noUnacceptedIntermediateSameNetKelvinMerges');
  const six=GATE_REQUEST_IDS.filter(x=>x.endsWith('_gate_local'));
  demand(contacts.localSixExactPass===true&&seteq(contacts.localSixContracts.map(x=>x.connection),six)&&contacts.localSixContracts.every(x=>x.exactPreservationOrWTranslation===true&&x.segments===gate.segments.filter(s=>s.connection===x.connection).length&&x.vias===gate.vias.filter(v=>v.connection===x.connection).length),'sixLocalGateRoutesPreservedOrAuthorizedTranslation');
  demand(Array.isArray(contacts.filterCrossLayerCopperProjections)&&contacts.filterCrossLayerCopperProjections.every(x=>x.sameLayerShort===false)&&e.noiseQualified===false,'filterProjectionFindingsRemainNoiseUnqualified');

  const power=read(r.powerPlan),ps=read(r.powerSaved),wi=read(r.wIntegration);
  demand(ps.passIdentityAndWContinuity&&ps.qualified===false&&ps.sourceUnchanged&&rel(ps.board)===pcb&&ps.boardSha256Before===bsha&&ps.boardSha256After===bsha,'freshSavedPowerSubsetAudit');
  for(const [key,p]of Object.entries({powerPlan:r.powerPlan,integration:r.wIntegration,mergedPlan:r.plan,writerReport:r.write}))demand(rel(ps.inputs[key].path)===p&&ps.inputs[key].sha256===sha(p),'savedPowerInputBinding:'+key);
  demand(rel(ps.source.path)===r.unroutedBase&&ps.source.sha256===sha(r.unroutedBase)&&power.sourceSha256===sha(r.unroutedBase),'savedPowerUnroutedSourceBinding');
  demand(ps.entireWriterContractMatchesSavedCopper===true&&ps.exactPowerPlanMergedMembership===true&&ps.allPowerMembersMatchUniqueSavedNativeUuid===true,'savedPowerUniqueActualCopperProof');
  demand(ps.counts.boardSegments===counts.segments&&ps.counts.boardVias===counts.vias&&ps.counts.boardZones===0&&ps.counts.powerSegments===power.segments.length&&ps.counts.powerVias===power.vias.length&&ps.counts.powerMatchedNativeObjects===power.segments.length+power.vias.length,'dynamicPowerSubsetCounts');
  const powerMembers=[...power.segments,...power.vias];
  demand(seteq(ps.matchedPowerObjects.map(x=>x.name),powerMembers.map(x=>x.name))&&new Set(ps.matchedPowerObjects.map(x=>x.uuid)).size===powerMembers.length,'allPowerMembersHaveUniqueNativeObjects');
  for(const row of ps.matchedPowerObjects){const a=byUuid.get(row.uuid),member=powerMembers.find(x=>x.name===row.name),via=row.kind==='via';demand(a&&a.kind===row.kind&&a.net===row.net&&eq(via?contract.viaKey(a):contract.segmentKey(a),via?contract.viaKey(member):contract.segmentKey(member)),'actualPowerSubsetUuidAndGeometry:'+row.name);}
  const wo=ps.wOutput,wNames=[...wi.newSegments,...wi.newVias].map(x=>x.name),wRows=ps.matchedPowerObjects.filter(x=>wNames.includes(x.name));
  demand(wo.onlyOutputObjectsAndTwoEndpointPadsUsed&&wo.allOutputObjectsConnected&&wo.Q6DrainToJ2Pad3Connected&&wo.contactClearanceMM===0&&wo.segments===wi.newSegments.length&&wo.vias===wi.newVias.length,'wOutputActualNativeBranchContinuity');
  demand(wRows.length===wNames.length&&seteq(wo.matchedUuids,wRows.map(x=>x.uuid))&&wo.checkedNodeCount===wNames.length+2&&wo.reachedNodeCount===wo.checkedNodeCount,'wOutputAllActualObjectsAndTwoPadsConnected');
  for(const [key,ref,pin]of [['source','Q6','2'],['destination','J2','3']]){const pad=byUuid.get(wo[key].uuid);demand(pad?.kind==='pad'&&pad.ref===ref&&pad.pin===pin&&pad.net==='PHASE_W'&&wo[key].ref===ref&&wo[key].pin===pin&&wo[key].net==='PHASE_W','wOutputActualEndpointIdentity:'+key);}

  for(const name of ['stm32G474.kicad_sch','power_stage.kicad_sch','interfaces.kicad_sch','power_input.kicad_sch','usb_service.kicad_sch'])demand(sha(path.posix.dirname(pcb)+'/'+name)===sha(path.posix.dirname(e.source.board)+'/'+name),'source08SchematicPreserved:'+name);
  const sourceDir=path.posix.dirname(e.source.board),candidateDir=path.posix.dirname(pcb);
  const support=['fp-lib-table','sym-lib-table','MotorDriver_Custom.kicad_sym',...fs.readdirSync(path.join(root,sourceDir,'MotorDriver_Footprints.pretty')).filter(x=>x.endsWith('.kicad_mod')).map(x=>'MotorDriver_Footprints.pretty/'+x)];
  for(const name of support)demand(sha(candidateDir+'/'+name)===sha(sourceDir+'/'+name),'source08LocalLibraryPreserved:'+name);
  const prev=e.previousArchive;demand(prev&&valid(prev.root)&&valid(prev.evidence),'previousArchiveDeclared');
  const pe=read(prev.evidence);demand(pe.revision==='S3-DRAFT-10A'&&Array.isArray(pe.inputs),'preservedPreviousManifest');
  for(const type of ['drill_out_of_range','hole_clearance'])demand(finiteCount(pe.remaining?.byType?.[type])&&types[type]===pe.remaining.byType[type],'unchangedIntrinsicManufacturingViolations:'+type);
  for(const f of pe.inputs)remember(prev.root+'/'+f.path,f.sha256);
 }catch(error){if(!errors.includes(error.message))errors.push(error.stack||error.message);}
 for(const [p,s]of seen)try{check(hash(fs.readFileSync(path.join(root,p)))===s,'unchangedDuringVerification:'+p);}catch(error){check(false,'unreadableAtFinalCheck:'+p);}
 return {status:errors.length?'FAIL_FINAL11_EVIDENCE_REQUIRED':'PASS_S3_PARTIAL_ROUTING_PROVENANCE_ONLY',pass:errors.length===0,checks:checks.length,counts,remaining,gateBranches,errors,qualified:false,routingComplete:false,fabricationReady:false};
}
function runCli(){const a=process.argv.slice(2),i=a.indexOf('--evidence');const r=verify({evidence:i>=0?a[i+1]:undefined,selfTest:a.includes('--self-test')});console.log(JSON.stringify(r,null,2));if(!r.pass)process.exitCode=1;return r;}
module.exports={verify,runCli,boardObjects,exactLiteralPattern,ALLOWED,GATE_REQUEST_IDS,REPORTS,TOOLS};
if(require.main===module||path.basename(require.main?.filename||'')==='verify_pre_pcb.js')runCli();
