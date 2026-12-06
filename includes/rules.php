<?php
/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
if (!defined('ABSPATH')) { exit; }
/** Pure server-side validation and state transitions. No store mutations. */
final class SOH_Ops_Rules {
    public const MODULES = ['catalog','quality','orders','payments','seo','tiktok','meta','affiliates','crm','weekly','direction','brand','web','analytics','campaigns','suppliers','support','rewards','finance','margin','compliance','localization','disputes'];
    public const LEVELS = ['Verified','Third-party claim','Pending confirmation'];
    public const STATES = ['Open','Investigating','Awaiting approval','Approved','Deferred','Resolved','Rejected','Archived'];
    public const PRIORITIES = ['Critical','High','Medium','Low'];
    public const METRICS = ['paid_orders','revenue','ad_spend','clicks','purchases','failed_payments','payment_attempts','sessions','emails_sent','stock','indexed_pages'];
    public static function str($v, int $max=6000, int $min=0): string {
        if (!is_string($v) || strlen($v)>$max*4 || !preg_match('//u', $v)) { throw new InvalidArgumentException('Invalid text.'); }
        $v=trim(wp_strip_all_tags($v));
        $length=preg_match_all('/./us',$v);
        if ($length===false || $length<$min || $length>$max) { throw new InvalidArgumentException('A required text value is missing or too long.'); }
        return $v;
    }
    public static function choice($v,array $choices): string {
        if (!is_string($v) || !in_array($v,$choices,true)) { throw new InvalidArgumentException('Invalid selection.'); }
        return $v;
    }
    public static function date($v,bool $optional=false): string {
        if ($optional && $v==='') { return ''; }
        if (!is_string($v) || !preg_match('/^\d{4}-\d{2}-\d{2}$/D',$v)) { throw new InvalidArgumentException('Use a valid date.'); }
        [$y,$m,$d]=array_map('intval',explode('-',$v));
        if (!checkdate($m,$d,$y)) { throw new InvalidArgumentException('Use a valid date.'); }
        return $v;
    }
    public static function url($v): string {
        if ($v==='') { return ''; }
        if (!is_string($v) || strlen($v)>2000 || !filter_var($v,FILTER_VALIDATE_URL)) { throw new InvalidArgumentException('Invalid source URL.'); }
        $u=parse_url($v);
        if (!$u || !in_array(strtolower($u['scheme']??''),['https','http'],true) || isset($u['user']) || isset($u['pass'])) { throw new InvalidArgumentException('Use an HTTP(S) URL without credentials.'); }
        return $v;
    }
    public static function evidence($raw): array {
        if (!is_array($raw)) { throw new InvalidArgumentException('Invalid evidence.'); }
        return ['id'=>self::str($raw['id']??'',240),'label'=>self::str($raw['label']??'',240,1),'note'=>self::str($raw['note']??'',6000,1),'url'=>self::url($raw['url']??''),'date'=>self::date($raw['date']??''),'classification'=>self::choice($raw['classification']??'',self::LEVELS)];
    }
    public static function record($raw): array {
        if (!is_array($raw)) { throw new InvalidArgumentException('Invalid record.'); }
        $r=[];
        foreach (['id','title','product','channel','owner','createdAt','updatedAt'] as $k) { $r[$k]=self::str($raw[$k]??'',240,in_array($k,['title','product','channel','owner'])?1:0); }
        if (strlen($r['title'])<3) { throw new InvalidArgumentException('Use a descriptive title.'); }
        foreach (['description','hypothesis','proposedChange','rollbackPlan','successCriteria','result'] as $k) { $r[$k]=self::str($raw[$k]??''); }
        $r['module']=self::choice($raw['module']??'',self::MODULES);
        $r['kind']=self::choice($raw['kind']??'',['Task','Proposal','Incident','Experiment','Risk','Reference']);
        $r['priority']=self::choice($raw['priority']??'',self::PRIORITIES);
        $r['status']=self::choice($raw['status']??'',self::STATES);
        $r['evidenceLevel']=self::choice($raw['evidenceLevel']??'',self::LEVELS);
        $r['date']=self::date($raw['date']??''); $r['nextReview']=self::date($raw['nextReview']??'',true);
        foreach (['riskImpact','riskLikelihood'] as $k) {
            if (!isset($raw[$k]) || !is_int($raw[$k]) || $raw[$k]<1 || $raw[$k]>5) { throw new InvalidArgumentException('Risk ratings must be integers from 1 to 5.'); }
            $r[$k]=$raw[$k];
        }
        if (!is_array($raw['fields']??null) || count($raw['fields'])>50 || !is_array($raw['evidence']??null) || count($raw['evidence'])>100) { throw new InvalidArgumentException('Too many or invalid record fields.'); }
        $r['fields']=[];
        foreach ($raw['fields'] as $k=>$v) { $r['fields'][self::str((string)$k,240,1)]=self::str($v); }
        $r['evidence']=array_map([self::class,'evidence'],$raw['evidence']);
        return $r;
    }
    public static function decision(array $r,string $uuid,string $at,string $actor,string $disposition,string $reason,string $revisit): array {
        return ['id'=>'DEC-'.$uuid,'recordId'=>$r['id'],'title'=>$r['title'],'module'=>$r['module'],'product'=>$r['product'],'channel'=>$r['channel'],'priority'=>$r['priority'],'at'=>$at,'actor'=>$actor,'disposition'=>$disposition,'reason'=>$reason,'revisitWhen'=>$revisit,'proposal'=>$r['proposedChange'],'rollback'=>$r['rollbackPlan'],'evidenceLevel'=>$r['evidenceLevel']];
    }
    public static function apply(array $w,$c,string $actor,string $at,string $uuid): array {
        if (!is_array($c)) { throw new InvalidArgumentException('Invalid command.'); }
        $type=self::choice($c['type']??'',['saveRecord','addEvidence','decision','saveMeasurement']);
        $event=['id'=>$uuid,'at'=>$at,'actor'=>$actor,'action'=>'','recordId'=>'','title'=>'','detail'=>''];
        if ($type==='saveRecord') {
            $r=self::record($c['record']??null); $existing=null; $index=null;
            foreach ($w['records'] as $i=>$old) { if ($old['id']===$r['id']) { $existing=$old;$index=$i;break; } }
            if ($r['id'] && !$existing) { throw new InvalidArgumentException('Record not found. Refresh the workspace.'); }
            if (in_array($r['status'],['Approved','Rejected'],true) && $r['status']!==($existing['status']??'')) { throw new InvalidArgumentException('Use the approval review to record this decision.'); }
            if ($r['status']==='Resolved' && !$r['result']) { throw new InvalidArgumentException('Record an observed result before resolving.'); }
            if ($r['evidenceLevel']==='Verified' && !array_filter($r['evidence'],static fn($e)=>$e['classification']==='Verified')) { throw new InvalidArgumentException('Verified records require dated verified evidence.'); }
            if ($r['status']==='Awaiting approval' && (!$r['proposedChange'] || !$r['rollbackPlan'] || !$r['successCriteria'])) { throw new InvalidArgumentException('A proposal needs a change, rollback and success criteria.'); }
            $r['id']=$existing['id']??'SOH-'.$uuid; $r['createdAt']=$existing['createdAt']??$at; $r['updatedAt']=$at;
            if (($existing['status']??'')==='Approved') {
                $a=$existing;$b=$r;unset($a['updatedAt'],$b['updatedAt']);
                if ($a!=$b) { $r['status']='Awaiting approval';$w['decisions'][]=self::decision($existing,$uuid,$at,$actor,'Superseded','The approved record changed; review is required again.','Before any external action'); }
            }
            if ($index!==null) { $w['records'][$index]=$r; } else { $w['records'][]=$r; }
            $event['action']=$existing?'Record updated':'Record created';$event['recordId']=$r['id'];$event['title']=$r['title'];$event['detail']=wp_json_encode(['before'=>$existing,'after'=>$r]);
        } elseif ($type==='addEvidence' || $type==='decision') {
            $id=self::str($c['recordId']??'',240,1);$index=null;
            foreach ($w['records'] as $i=>$old) { if ($old['id']===$id) { $index=$i;break; } }
            if ($index===null) { throw new InvalidArgumentException('Record not found.'); }
            $r=$w['records'][$index];
            if ($type==='addEvidence') {
                if (count($r['evidence'])>=100) { throw new InvalidArgumentException('Evidence limit reached. Create a follow-up record.'); }
                $e=self::evidence($c['evidence']??null);$e['id']='EV-'.$uuid;$r['evidence'][]=$e;
                if ($r['status']==='Approved') { $w['decisions'][]=self::decision($r,$uuid,$at,$actor,'Superseded','Evidence changed after approval.','Before any external action');$r['status']='Awaiting approval'; }
                $event['action']='Evidence added';$event['detail']=wp_json_encode($e);
            } else {
                if (($c['acknowledge']??null)!==true) { throw new InvalidArgumentException('Acknowledge that this records a decision only.'); }
                if ($r['status']!=='Awaiting approval') { throw new InvalidArgumentException('Send the record to the approval queue first.'); }
                $disposition=self::choice($c['disposition']??'',['Approved','Rejected','Deferred']);
                $reason=self::str($c['reason']??'',6000,5);$revisit=self::str($c['revisitWhen']??'',6000,3);
                if ($disposition==='Approved' && (!$r['proposedChange'] || !$r['rollbackPlan'] || !$r['successCriteria'] || !$r['nextReview'] || !$r['owner'] || $r['owner']==='Unassigned' || !$r['evidence'])) { throw new InvalidArgumentException('Approval requires evidence, a named owner, next review, proposal, rollback and success criteria.'); }
                $d=self::decision($r,$uuid,$at,$actor,$disposition,$reason,$revisit);$w['decisions'][]=$d;$r['status']=$disposition;
                $event['action']='Decision: '.strtolower($disposition);$event['detail']=wp_json_encode($d);
            }
            $r['updatedAt']=$at;$w['records'][$index]=$r;$event['recordId']=$r['id'];$event['title']=$r['title'];
        } else {
            $raw=$c['measurement']??null;if (!is_array($raw)) { throw new InvalidArgumentException('Invalid measurement.'); }
            $m=[];foreach (['id','channel','product','scope','createdAt'] as $k) { $m[$k]=self::str($raw[$k]??'',240,in_array($k,['channel','product','scope'])?1:0); }
            $m['source']=self::str($raw['source']??'',6000,3);$m['url']=self::url($raw['url']??'');$m['date']=self::date($raw['date']??'');
            $m['module']=self::choice($raw['module']??'',self::MODULES);$m['metric']=self::choice($raw['metric']??'',self::METRICS);$m['evidenceLevel']=self::choice($raw['evidenceLevel']??'',self::LEVELS);
            $v=$raw['value']??null;if ((!is_int($v)&&!is_float($v)) || !is_finite((float)$v) || $v<0 || $v>1e12) { throw new InvalidArgumentException('Use a finite, non-negative measurement.'); }$m['value']=$v;
            $index=null;$existing=null;
            foreach ($w['measurements'] as $i=>$old) {
                if ($old['id']===$m['id']) { $index=$i;$existing=$old;continue; }
                if ($old['metric']===$m['metric'] && $old['date']===$m['date'] && $old['module']===$m['module'] && $old['channel']===$m['channel'] && $old['product']===$m['product'] && strtolower(trim($old['scope']))===strtolower(trim($m['scope']))) { throw new InvalidArgumentException('A measurement already exists for this date and scope. Edit it to avoid double counting.'); }
            }
            if ($m['id'] && !$existing) { throw new InvalidArgumentException('Measurement not found.'); }
            $m['id']=$existing['id']??'M-'.$uuid;$m['createdAt']=$existing['createdAt']??$at;
            if ($index!==null) { $w['measurements'][$index]=$m; } else { $w['measurements'][]=$m; }
            $event['action']=$existing?'Measurement corrected':'Measurement added';$event['recordId']=$m['id'];$event['title']=$m['metric'];$event['detail']=wp_json_encode(['before'=>$existing,'after'=>$m]);
        }
        if (strlen(wp_json_encode($w))>1500000) { throw new InvalidArgumentException('Workspace limit reached. Export a backup before further work.'); }
        return ['workspace'=>$w,'event'=>$event];
    }
}
