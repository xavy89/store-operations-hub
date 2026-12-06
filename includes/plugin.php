<?php
/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
if (!defined('ABSPATH')) { exit; }
final class SOH_Ops_Plugin {
    public static function allowed(): bool { return is_user_logged_in() && current_user_can('manage_options') && current_user_can('store_operations_hub'); }
    public static function activate(bool $network_wide=false): void {
        if (!current_user_can('activate_plugins')) { wp_die('Administrator access required.'); }
        if ($network_wide) { wp_die('Network activation is not supported. Activate Store Operations Hub on one site at a time.'); }
        global $wpdb;
        require_once ABSPATH.'wp-admin/includes/upgrade.php';
        $charset=$wpdb->get_charset_collate();
        dbDelta("CREATE TABLE {$wpdb->prefix}soh_ops_workspace (
          id bigint unsigned NOT NULL,
          revision bigint unsigned NOT NULL DEFAULT 0,
          payload longtext NOT NULL,
          updated_at varchar(32) NOT NULL,
          PRIMARY KEY  (id)
        ) ENGINE=InnoDB $charset;");
        dbDelta("CREATE TABLE {$wpdb->prefix}soh_ops_audit (
          id varchar(64) NOT NULL,
          at varchar(32) NOT NULL,
          actor varchar(240) NOT NULL,
          action varchar(100) NOT NULL,
          record_id varchar(240) NOT NULL,
          title varchar(240) NOT NULL,
          detail longtext NOT NULL,
          PRIMARY KEY  (id),
          KEY record_id (record_id(100)),
          KEY at (at)
        ) ENGINE=InnoDB $charset;");
        $tables=$wpdb->get_results($wpdb->prepare('SHOW TABLE STATUS WHERE Name IN (%s,%s)',$wpdb->prefix.'soh_ops_workspace',$wpdb->prefix.'soh_ops_audit'),ARRAY_A);
        if (!is_array($tables) || count($tables)!==2 || array_filter($tables,static fn($table)=>strtoupper($table['Engine']??'')!=='INNODB')) {
            wp_die('Store Operations Hub requires InnoDB tables for atomic workspace and audit saves. Check the database configuration before activation.');
        }
        $now=gmdate('c');$initial=['records'=>[],'measurements'=>[],'decisions'=>[]];
        $wpdb->query($wpdb->prepare("INSERT IGNORE INTO {$wpdb->prefix}soh_ops_workspace (id,revision,payload,updated_at) VALUES (1,0,%s,%s)",wp_json_encode($initial),$now));
        $row=$wpdb->get_var("SELECT id FROM {$wpdb->prefix}soh_ops_workspace WHERE id=1");
        if (!$row) { wp_die('Operations Hub tables could not be created. No store records were changed.'); }
        $role=get_role('administrator');if ($role) { $role->add_cap('store_operations_hub'); }
    }
    public static function menu(): void {
        if (!self::allowed()) { return; }
        add_menu_page('Store Operations Hub','Store Operations','store_operations_hub','store-operations',[self::class,'screen'],'dashicons-chart-area',58);
    }
    public static function screen(): void {
        if (!self::allowed()) { wp_die('Administrator access required.',403); }
        echo '<div id="store-ops-root"></div><noscript>Enable JavaScript to use the Operations Hub.</noscript>';
    }
    public static function assets(string $hook): void {
        if ($hook!=='toplevel_page_store_operations_hub' && $hook!=='toplevel_page_store-operations') { return; }
        if (!self::allowed()) { return; }
        wp_enqueue_style('store-ops',plugins_url('assets/hub.css',SOH_OPS_FILE),[],SOH_OPS_VERSION);
        wp_enqueue_script('store-ops',plugins_url('assets/hub.js',SOH_OPS_FILE),[],SOH_OPS_VERSION,true);
        $user = wp_get_current_user();
        $words = preg_split('/\s+/u', trim($user->display_name), -1, PREG_SPLIT_NO_EMPTY);
        $initials = '';
        foreach (array_slice($words, 0, 2) as $word) {
            if (preg_match('/^./u', $word, $first)) { $initials .= strtoupper($first[0]); }
        }
        $config = [
            'api' => rest_url('store-ops/v1/'), 'nonce' => wp_create_nonce('wp_rest'),
            'user' => $user->display_name, 'initials' => $initials,
            'login' => wp_login_url(admin_url('admin.php?page=store-operations')),
            'brandName' => wp_strip_all_tags(get_bloginfo('name')),
            'timezone' => wp_timezone_string() ?: 'UTC',
            'currency' => function_exists('get_woocommerce_currency') ? get_woocommerce_currency() : 'USD',
        ];
        wp_add_inline_script('store-ops', 'window.StoreOps=' . wp_json_encode($config, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';', 'before');
    }
    public static function permission($request) {
        if (!self::allowed()) { return new WP_Error('soh_ops_forbidden','Administrator access required.',['status'=>403]); }
        if (!wp_verify_nonce($request->get_header('X-WP-Nonce'),'wp_rest')) { return new WP_Error('soh_ops_nonce','Your session expired. Reload this page.',['status'=>403]); }
        $origin=$request->get_header('origin');
        if ($origin) {
            $parts=wp_parse_url(admin_url());$expected=$parts['scheme'].'://'.$parts['host'].(isset($parts['port'])?':'.$parts['port']:'');
            if (rtrim($origin,'/')!==$expected) { return new WP_Error('soh_ops_origin','Cross-origin access denied.',['status'=>403]); }
        }
        return true;
    }
    public static function routes(): void {
        register_rest_route('store-ops/v1', '/overview', [
            'methods' => 'GET', 'permission_callback' => [self::class, 'permission'],
            'callback' => [SOH_Ops_Overview::class, 'serve'],
        ]);
        foreach (['workspace'=>['GET','POST'],'store'=>['GET'],'connections'=>['GET']] as $path=>$methods) {
            register_rest_route('store-ops/v1','/'.$path,['methods'=>$methods,'permission_callback'=>[self::class,'permission'],'callback'=>[self::class,$path]]);
        }
    }
    public static function reply($data,int $status=200) {
        return new WP_REST_Response($data,$status,['Cache-Control'=>'no-store, private','X-Robots-Tag'=>'noindex, nofollow','X-Content-Type-Options'=>'nosniff']);
    }
    private static function read(): array {
        global $wpdb;
        $row=$wpdb->get_row("SELECT revision,payload,updated_at FROM {$wpdb->prefix}soh_ops_workspace WHERE id=1",ARRAY_A);
        if (!$row) { throw new RuntimeException('Storage is unavailable. Reactivate the plugin to check its tables.'); }
        $w=json_decode($row['payload'],true,32,JSON_THROW_ON_ERROR);
        $audit=$wpdb->get_results("SELECT id,at,actor,action,record_id AS recordId,title,detail FROM {$wpdb->prefix}soh_ops_audit ORDER BY at DESC,id DESC LIMIT 100",ARRAY_A);
        return ['workspace'=>$w,'revision'=>(int)$row['revision'],'updatedAt'=>$row['updated_at'],'audit'=>$audit?:[],'canEdit'=>true,'mode'=>'saved'];
    }
    public static function workspace($request) {
        global $wpdb;$transaction=false;
        try {
            if ($request->get_method()==='GET') { return self::reply(self::read()); }
            if (strlen($request->get_body())>300000) { return self::reply(['error'=>'Request is too large.'],413); }
            if (stripos($request->get_header('content-type'),'application/json')===false) { return self::reply(['error'=>'JSON is required.'],415); }
            $body=json_decode($request->get_body(),true,32,JSON_THROW_ON_ERROR);
            if (!is_array($body) || !isset($body['revision']) || !is_int($body['revision']) || $body['revision']<0) { throw new InvalidArgumentException('A valid revision is required.'); }
            $current=self::read();
            if ($current['revision']!==$body['revision']) { return self::reply(['error'=>'Another administrator saved a newer revision. Refresh and review your draft.'],409); }
            $now=gmdate('c');$user=wp_get_current_user();$actor=$user->display_name.' (WP #'.$user->ID.')';
            $result=SOH_Ops_Rules::apply($current['workspace'],$body['command']??null,$actor,$now,wp_generate_uuid4());
            if ($wpdb->query('START TRANSACTION')===false) { throw new RuntimeException('Transaction unavailable.'); }$transaction=true;
            $saved=$wpdb->query($wpdb->prepare("UPDATE {$wpdb->prefix}soh_ops_workspace SET payload=%s,revision=revision+1,updated_at=%s WHERE id=1 AND revision=%d",wp_json_encode($result['workspace']),$now,$body['revision']));
            if ($saved!==1) { $wpdb->query('ROLLBACK');$transaction=false;return self::reply(['error'=>'A newer change was saved. Refresh and review your draft.'],409); }
            $e=$result['event'];$logged=$wpdb->insert($wpdb->prefix.'soh_ops_audit',['id'=>$e['id'],'at'=>$e['at'],'actor'=>$e['actor'],'action'=>$e['action'],'record_id'=>$e['recordId'],'title'=>$e['title'],'detail'=>$e['detail']]);
            if (!$logged) { throw new RuntimeException('Audit storage unavailable.'); }
            if ($wpdb->query('COMMIT')===false) { throw new RuntimeException('Commit failed.'); }$transaction=false;
            return self::reply(self::read());
        } catch (InvalidArgumentException|JsonException $e) {
            if ($transaction) { $wpdb->query('ROLLBACK'); }
            return self::reply(['error'=>$e->getMessage()],400);
        } catch (Throwable $e) {
            if ($transaction) { $wpdb->query('ROLLBACK'); }
            return self::reply(['error'=>'The workspace could not be saved or loaded. Keep your draft and reload to check the latest revision.'],503);
        }
    }
    public static function connections($request) {
        require_once ABSPATH.'wp-admin/includes/plugin.php';
        $installed=get_plugins();$specs=[
            ['WooCommerce',['woocommerce/woocommerce.php'],'Local reports cover paid orders, refunds, product and variant stock, and paginated order summaries.'],
            ['Payments',[],'Review WooCommerce payment methods and order states. Processor responses and bank settlement require source evidence; no payment gateway is connected by this plugin.'],
            ['Email and CRM',[],'Record campaign and lifecycle reviews manually. No email platform, SMS service or automation API is connected.'],
            ['Advertising and analytics',[],'Record dated measurements and source links. Ad accounts, web analytics and search reporting are not connected.'],
            ['Affiliates and rewards',[],'Review eligible orders, commission terms and refunds manually. No affiliate payout or store-credit adapter is included.'],
            ['Shipping and fulfillment',[],'Record carrier and delivery evidence manually. No shipping-label purchase, carrier tracking or fulfillment API is connected.'],
            ['Product quality',[],'Attach applicable quality documents, supplier evidence or batch references. Document-to-variant matching is manual.'],
        ];$items=[];
        foreach ($specs as [$label,$slugs,$scope]) {
            $found=[];foreach ($slugs as $slug) { if (isset($installed[$slug])) { $found[]=['name'=>$installed[$slug]['Name'],'version'=>$installed[$slug]['Version'],'active'=>is_plugin_active($slug)||is_plugin_active_for_network($slug)]; } }
            $items[]=['name'=>$label,'plugins'=>$found,'adapter'=>$label==='WooCommerce'&&function_exists('wc_get_orders')?'Local read ready':'Not connected','scope'=>$scope];
        }
        return self::reply(['items'=>$items,'observedAt'=>gmdate('c'),'source'=>home_url(),'notice'=>'Installed or active is not evidence of valid external authorization. No tokens or credentials are read by this screen.']);
    }
    public static function store($request) {
        if (!function_exists('wc_get_orders') || !function_exists('wc_get_products')) { return self::reply(['error'=>'Activate WooCommerce in this installation to read store data.'],503); }
        try {
            $kind=SOH_Ops_Rules::choice($request->get_param('kind')?:'products',['products','orders']);
            $rawPage=$request->get_param('page')??'1';
            if (!is_scalar($rawPage) || !preg_match('/^[1-9]\d{0,3}$/D',(string)$rawPage)) { throw new InvalidArgumentException('Invalid page.'); }$page=(int)$rawPage;
            $items=[];$limit=25;
            if ($kind==='products') {
                $args=['limit'=>$limit,'page'=>$page,'paginate'=>true,'orderby'=>'ID','order'=>'DESC','status'=>'publish'];
                $parent=$request->get_param('parent');
                if ($parent) { $parent=filter_var($parent,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);if (!$parent) { throw new InvalidArgumentException('Invalid parent product.'); }$args['type']='variation';$args['parent']=(int)$parent; }
                $sku=SOH_Ops_Rules::str($request->get_param('sku')??'',100);if ($sku!=='') { $args['sku']=$sku; }
                $result=wc_get_products($args);
                foreach ($result->products as $p) {
                    $items[]=['id'=>$p->get_id(),'name'=>$p->get_name(),'sku'=>$p->get_sku(),'type'=>$p->get_type(),'parent'=>$p->get_parent_id(),'status'=>$p->get_stock_status(),'quantity'=>$p->get_stock_quantity(),'managed'=>$p->managing_stock(),'price'=>$p->get_price(),'currency'=>get_woocommerce_currency(),'url'=>get_permalink($p->get_id()),'editUrl'=>admin_url('post.php?post='.$p->get_id().'&action=edit')];
                }
                $total=(int)$result->total;$pages=(int)$result->max_num_pages;
            } else {
                $args=['limit'=>$limit,'page'=>$page,'paginate'=>true,'orderby'=>'date','order'=>'DESC','type'=>'shop_order'];
                $from=$request->get_param('from')??'';$to=$request->get_param('to')??'';
                if ($from || $to) {
                    $from=SOH_Ops_Rules::date($from);$to=SOH_Ops_Rules::date($to);
                    if ($from>$to || (strtotime($to)-strtotime($from))>366*86400) { throw new InvalidArgumentException('Choose an ordered date range of at most 367 days.'); }
                    $args['date_created']=$from.'...'.$to;
                }
                $status=$request->get_param('status')??'';
                if ($status!=='') { $args['status']=SOH_Ops_Rules::choice($status,array_keys(wc_get_order_statuses())); }
                $gateway=SOH_Ops_Rules::str($request->get_param('gateway')??'',100);if ($gateway!=='') { $args['payment_method']=$gateway; }
                $result=wc_get_orders($args);
                foreach ($result->orders as $o) {
                    $created=$o->get_date_created();$paid=$o->get_date_paid();
                    $items[]=['id'=>$o->get_id(),'number'=>$o->get_order_number(),'date'=>$created?$created->date('c'):'','status'=>$o->get_status(),'total'=>$o->get_total(),'refunded'=>$o->get_total_refunded(),'currency'=>$o->get_currency(),'paymentMethod'=>$o->get_payment_method(),'paidAt'=>$paid?$paid->date('c'):'','url'=>$o->get_edit_order_url()];
                }
                $total=(int)$result->total;$pages=(int)$result->max_num_pages;
            }
            return self::reply(['kind'=>$kind,'items'=>$items,'page'=>$page,'pages'=>$pages,'total'=>$total,'observedAt'=>gmdate('c'),'source'=>home_url(),'timezone'=>wp_timezone_string(),'environment'=>wp_get_environment_type(),'notice'=>'Read from this installation only. A staging copy may contain old orders and stock. Order status is not proof of processor settlement. Results are paginated; no revenue totals are inferred.']);
        } catch (InvalidArgumentException $e) { return self::reply(['error'=>$e->getMessage()],400); }
        catch (Throwable $e) { return self::reply(['error'=>'Store data could not be read. Existing review records were not changed.'],503); }
    }
}
