<?php
/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
/**
 * Plugin Name: Store Operations Hub
 * Description: Administrator-only operational records, evidence, decisions and read-only WooCommerce reporting.
 * Version: 0.1.0-alpha.1
 * Requires at least: 6.5
 * Requires PHP: 8.2
 * Plugin URI: https://github.com/xavy89/store-operations-hub
 * Update URI: https://github.com/xavy89/store-operations-hub
 * Author: Store Operations Hub contributors
 * License: GPL-2.0-or-later
 * Text Domain: store-operations-hub
 */
if (!defined('ABSPATH')) { exit; }
define('SOH_OPS_VERSION', '0.1.0-alpha.1');
define('SOH_OPS_FILE', __FILE__);
require_once __DIR__ . '/includes/overview.php';
require_once __DIR__ . '/includes/rules.php';
require_once __DIR__ . '/includes/plugin.php';
register_activation_hook(__FILE__, ['SOH_Ops_Plugin', 'activate']);
add_action('admin_menu', ['SOH_Ops_Plugin', 'menu']);
add_action('admin_enqueue_scripts', ['SOH_Ops_Plugin', 'assets']);
add_action('rest_api_init', ['SOH_Ops_Plugin', 'routes']);
add_action('before_woocommerce_init', static function () {
    if (class_exists('Automattic\\WooCommerce\\Utilities\\FeaturesUtil')) {
        Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);
    }
});
