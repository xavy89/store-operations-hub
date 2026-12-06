<?php
/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('ABSPATH',__DIR__.'/stub/');
function wp_strip_all_tags($s){return strip_tags($s);}
function wp_json_encode($v){return json_encode($v,JSON_UNESCAPED_SLASHES);}
function is_user_logged_in(){return $GLOBALS['signed_in']??false;}
function current_user_can($cap){return in_array($cap,$GLOBALS['caps']??[],true);}
function wp_verify_nonce($value,$action){return $value==='valid' && $action==='wp_rest';}
function admin_url($path=''){return 'https://example.org/wp-admin/'.$path;}
function wp_parse_url($url){return parse_url($url);}
class WP_Error{function __construct(public $code,public $message,public $data){}}
class Req{function __construct(public $headers=[]){ } function get_header($key){return $this->headers[$key]??'';}}
require __DIR__.'/../includes/rules.php';
require __DIR__.'/../includes/plugin.php';
$tests=0;
function ok($condition,$label){global $tests;if(!$condition)throw new Exception('FAIL: '.$label);$tests++;echo "PASS $label\n";}
function rejects($fn,$label){try{$fn();}catch(InvalidArgumentException $e){ok(true,$label);return;}ok(false,$label);}
$empty=['records'=>[],'measurements'=>[],'decisions'=>[]];
$record=['id'=>'','title'=>'Review example','module'=>'weekly','kind'=>'Proposal','priority'=>'High','status'=>'Open','product'=>'All products','channel'=>'Operations','owner'=>'Unassigned','date'=>'2026-11-14','nextReview'=>'','evidenceLevel'=>'Pending confirmation','description'=>'','hypothesis'=>'','proposedChange'=>'Review the export','rollbackPlan'=>'Discard draft','successCriteria'=>'Totals reconcile','result'=>'','riskImpact'=>3,'riskLikelihood'=>2,'fields'=>[],'evidence'=>[],'createdAt'=>'','updatedAt'=>''];
$now='2026-11-14T20:00:00Z';$n=0;
function apply($w,$c){global $n,$now;return SOH_Ops_Rules::apply($w,$c,'Test admin (WP #2)',$now,sprintf('%08d-0000-4000-8000-000000000000',++$n));}
$x=apply($empty,['type'=>'saveRecord','record'=>$record]);$w=$x['workspace'];$r=$w['records'][0];
ok($r['id']!==''&&$x['event']['actor']==='Test admin (WP #2)','Create record with server ID and actor');
ok($empty['records']===[],'Original workspace is immutable');
$bad=$record;$bad['status']='Approved';rejects(fn()=>apply($empty,['type'=>'saveRecord','record'=>$bad]),'No approval via record status');
$bad['status']='Rejected';rejects(fn()=>apply($empty,['type'=>'saveRecord','record'=>$bad]),'No rejection via record status');
$bad=$record;$bad['evidenceLevel']='Verified';rejects(fn()=>apply($empty,['type'=>'saveRecord','record'=>$bad]),'Verified requires dated evidence');
$bad=$record;$bad['status']='Resolved';rejects(fn()=>apply($empty,['type'=>'saveRecord','record'=>$bad]),'Resolved requires result');
$bad=$record;$bad['date']='2026-02-30';rejects(fn()=>apply($empty,['type'=>'saveRecord','record'=>$bad]),'Invalid calendar date rejected');
$bad=$record;$bad['riskImpact']=6;rejects(fn()=>apply($empty,['type'=>'saveRecord','record'=>$bad]),'Out-of-range risk rejected');
$bad=$record;$bad['module']='invented';rejects(fn()=>apply($empty,['type'=>'saveRecord','record'=>$bad]),'Unknown module rejected');
$r['status']='Awaiting approval';$w=apply($w,['type'=>'saveRecord','record'=>$r])['workspace'];
$d=['type'=>'decision','recordId'=>$r['id'],'disposition'=>'Approved','reason'=>'Evidence checked','revisitWhen'=>'After reconciliation','acknowledge'=>true];
rejects(fn()=>apply($w,$d),'Approval needs owner, checkpoint and source');
$r=$w['records'][0];$r['owner']='Store administrator';$r['nextReview']='2026-11-20';$w=apply($w,['type'=>'saveRecord','record'=>$r])['workspace'];
$ev=['id'=>'','label'=>'Source report','note'=>'Checked against store export','url'=>'https://example.org/report','date'=>'2026-11-14','classification'=>'Verified'];
$w=apply($w,['type'=>'addEvidence','recordId'=>$r['id'],'evidence'=>$ev])['workspace'];
$bad=$d;$bad['acknowledge']=false;rejects(fn()=>apply($w,$bad),'Explicit internal-decision acknowledgement required');
$w=apply($w,$d)['workspace'];ok($w['records'][0]['status']==='Approved'&&count($w['decisions'])===1,'Complete proposal approved and recorded');
rejects(fn()=>apply($w,$d),'Duplicate approval rejected');
$r=$w['records'][0];$r['proposedChange']='Revised proposal';$w=apply($w,['type'=>'saveRecord','record'=>$r])['workspace'];
ok($w['records'][0]['status']==='Awaiting approval'&&$w['decisions'][1]['disposition']==='Superseded','Editing approved record supersedes approval');
ok($w['decisions'][0]['proposal']==='Review the export','Original approval snapshot retained');
$w=apply($w,$d)['workspace'];$w=apply($w,['type'=>'addEvidence','recordId'=>$r['id'],'evidence'=>$ev])['workspace'];ok($w['records'][0]['status']==='Awaiting approval','New evidence invalidates approval');
foreach(['javascript:alert(1)','https://user:secret@example.org/report','file:///etc/passwd'] as $url){$bad=$ev;$bad['url']=$url;rejects(fn()=>SOH_Ops_Rules::evidence($bad),'Unsafe source URL rejected: '.explode(':',$url)[0]);}
$m=['id'=>'','metric'=>'ad_spend','value'=>10,'date'=>'2026-11-14','module'=>'tiktok','channel'=>'TikTok','product'=>'All products','source'=>'Report checked','url'=>'','scope'=>'Campaign A','evidenceLevel'=>'Verified','createdAt'=>''];
$w=apply($w,['type'=>'saveMeasurement','measurement'=>$m])['workspace'];$m['scope']=' CAMPAIGN A ';rejects(fn()=>apply($w,['type'=>'saveMeasurement','measurement'=>$m]),'Duplicate daily scope rejected case-insensitively');
$m=$w['measurements'][0];$m['value']=0;$w=apply($w,['type'=>'saveMeasurement','measurement'=>$m])['workspace'];ok($w['measurements'][0]['value']===0,'Explicit zero preserved in correction');
$m['value']=-1;rejects(fn()=>apply($w,['type'=>'saveMeasurement','measurement'=>$m]),'Negative metric rejected');
$bad=$record;$bad['title']='<script>alert(1)</script> Test';$x=apply($empty,['type'=>'saveRecord','record'=>$bad]);ok(!str_contains($x['workspace']['records'][0]['title'],'<'),'HTML tags removed on server');
$valid=new Req(['X-WP-Nonce'=>'valid','origin'=>'https://example.org']);
$GLOBALS['signed_in']=false;$GLOBALS['caps']=['manage_options','store_operations_hub'];ok(SOH_Ops_Plugin::permission($valid) instanceof WP_Error,'Anonymous access denied');
$GLOBALS['signed_in']=true;foreach([[],['read'],['manage_woocommerce'],['manage_options'],['store_operations_hub']] as $caps){$GLOBALS['caps']=$caps;ok(SOH_Ops_Plugin::permission($valid) instanceof WP_Error,'Customer/editor/manager or incomplete capability denied');}
$GLOBALS['caps']=['manage_options','store_operations_hub'];ok(SOH_Ops_Plugin::permission($valid)===true,'Authorized administrator with nonce allowed');
ok(SOH_Ops_Plugin::permission(new Req(['X-WP-Nonce'=>'bad'])) instanceof WP_Error,'Invalid nonce denied');
ok(SOH_Ops_Plugin::permission(new Req(['X-WP-Nonce'=>'valid','origin'=>'https://evil.example'])) instanceof WP_Error,'Cross-origin request denied');
rejects(fn()=>SOH_Ops_Rules::str(str_repeat('a',241),240),'Overlong ASCII title rejected');
rejects(fn()=>SOH_Ops_Rules::str(str_repeat('é',241),240),'Overlong Unicode title rejected');
ok(SOH_Ops_Rules::str(str_repeat('é',240),240)===str_repeat('é',240),'Maximum Unicode title accepted');
$first=SOH_Ops_Rules::apply($empty,['type'=>'saveRecord','record'=>$record],'Test admin',$now,'aaaaaaaa-0000-4000-8000-000000000001');
$second=SOH_Ops_Rules::apply($first['workspace'],['type'=>'saveRecord','record'=>$record],'Test admin',$now,'aaaaaaaa-0000-4000-8000-000000000002');
ok(count(array_unique(array_column($second['workspace']['records'],'id')))===2,'Record IDs stay distinct when UUID prefixes match');
foreach(['quality','payments','localization'] as $module){
    $generic=$record;$generic['module']=$module;
    $created=apply($empty,['type'=>'saveRecord','record'=>$generic]);
    ok($created['workspace']['records'][0]['module']===$module,'Generic workstream is accepted: '.$module);
}
foreach(['coas','bankful','spanish'] as $module){
    $legacy=$record;$legacy['module']=$module;
    rejects(fn()=>apply($empty,['type'=>'saveRecord','record'=>$legacy]),'Legacy private workstream is not imported: '.$module);
}
ok(SOH_Ops_Plugin::permission(new Req(['origin'=>'https://example.org'])) instanceof WP_Error,'A same-origin request still requires a nonce');
echo "TOTAL: $tests checks passed\n";
