<?php
/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }

define('ABSPATH', __DIR__ . '/stub/');
require __DIR__ . '/../includes/overview.php';

function current_datetime() { return $GLOBALS['clock']; }
function get_transient($key) { return $GLOBALS['cache'][$key] ?? false; }
function set_transient($key, $value, $ttl) { $GLOBALS['cache'][$key] = $value; }
function wc_get_order_statuses() { return ['wc-completed' => 'Completed', 'wc-pending' => 'Pending']; }
function wc_get_orders($query) { return $GLOBALS['rows'][$query['type']]; }
function wc_get_order($id) { return $GLOBALS['fixtures'][$id]; }
function get_woocommerce_currency() { return 'USD'; }
function wp_get_environment_type() { return 'local'; }
function home_url() { return 'https://example.test'; }
final class SOH_Ops_Plugin {
    public static function reply($data, $status = 200) { return [$status, $data]; }
}
final class ReportRequest {
    public function __construct(private array $params) {}
    public function get_param($key) { return $this->params[$key] ?? null; }
}
final class SampleOrder {
    public function __construct(private ?DateTimeImmutable $paid, private string $currency, private string $total) {}
    public function get_date_paid($context) { return $this->paid; }
    public function get_currency() { return $this->currency; }
    public function get_total() { return $this->total; }
}
function check($condition, $description) {
    if (!$condition) { throw new RuntimeException('FAIL ' . $description); }
    echo 'PASS ' . $description . PHP_EOL;
}
function report(array $params = []) { return SOH_Ops_Overview::serve(new ReportRequest($params)); }

$tz = new DateTimeZone('America/New_York');
$GLOBALS['clock'] = new DateTimeImmutable('2026-11-02 09:00:00', $tz);
$GLOBALS['rows'] = ['shop_order' => [1, 2], 'shop_order_refund' => []];
// The fall-back transition has two local 01:30 timestamps on the same calendar day.
$GLOBALS['fixtures'] = [
    1 => new SampleOrder(new DateTimeImmutable('2026-11-01T01:30:00-04:00'), 'USD', '0.10'),
    2 => new SampleOrder(new DateTimeImmutable('2026-11-01T01:30:00-05:00'), 'USD', '0.20'),
];
[$status, $data] = report();
check($status === 200 && $data['paidCount'] === 2, 'Both fall-back hours are counted');
$by_date = array_column($data['daily'], 'orders', 'date');
check(count($by_date) === 7 && $by_date['2026-11-01'] === 2 && $by_date['2026-11-02'] === 0, 'Chart buckets use calendar days across DST');
check(abs($data['paidValue'][0]['value'] - 0.30) < 0.0000001, 'Fractional amounts accumulate in the same currency');

$GLOBALS['rows']['shop_order'] = range(1, 1001);
check(report()[0] === 200, 'Cached complete report is available inside its window');
[$status, $data] = report(['refresh' => '1']);
check($status === 422 && !isset($data['paidCount']), 'Excessive paid-order volume returns no partial total');
$GLOBALS['rows'] = ['shop_order' => [], 'shop_order_refund' => range(1, 1001)];
check(report(['refresh' => '1'])[0] === 422, 'Excessive refund volume is handled independently');
$GLOBALS['rows'] = ['shop_order' => false, 'shop_order_refund' => []];
check(report(['refresh' => '1'])[0] === 503, 'An unavailable order query never produces a false zero');
$GLOBALS['rows'] = ['shop_order' => [], 'shop_order_refund' => []];
$GLOBALS['clock'] = $GLOBALS['clock']->modify('+1 day');
[$status, $data] = report();
check($status === 200 && $data['paidCount'] === 0 && $data['end'] === '2026-11-03', 'A new store day uses a new cache key');

foreach (['0', '8', ['7'], '7 days'] as $invalid) {
    check(report(['days' => $invalid])[0] === 400, 'Unsupported or non-scalar report window is rejected');
}
final class SampleRefund {
    public function __construct(private DateTimeImmutable $created, private string $currency, private string $amount) {}
    public function get_date_created($context) { return $this->created; }
    public function get_currency() { return $this->currency; }
    public function get_amount() { return $this->amount; }
}
$GLOBALS['fixtures'] = [
    1 => new SampleOrder(new DateTimeImmutable('2026-11-03T08:00:00-05:00'), 'USD', '12.30'),
    2 => new SampleOrder(new DateTimeImmutable('2026-11-03T08:30:00-05:00'), 'EUR', '20.00'),
    3 => new SampleOrder(null, 'USD', '999.00'),
    4 => new SampleOrder(new DateTimeImmutable('2026-11-04T08:00:00-05:00'), 'USD', '999.00'),
    5 => new SampleRefund(new DateTimeImmutable('2026-11-03T08:40:00-05:00'), 'USD', '2.50'),
    6 => new SampleRefund(new DateTimeImmutable('2026-11-02T08:40:00-05:00'), 'EUR', '100.00'),
];
$GLOBALS['rows'] = ['shop_order' => [1,2,3,4], 'shop_order_refund' => [5,6]];
[$status, $data] = report(['days'=>'1','refresh'=>'1']);
$paid = array_column($data['paidValue'],'value','currency');
$refunds = array_column($data['refundValue'],'value','currency');
check($status===200 && $data['paidCount']===2, 'Unpaid and future-dated orders are excluded even if returned by the query');
check(array_keys($paid)===['EUR','USD'] && abs($paid['EUR']-20)<0.0000001 && abs($paid['USD']-12.3)<0.0000001, 'Different currencies are reported separately without conversion');
check($data['refundCount']===1 && array_keys($refunds)===['USD'] && abs($refunds['USD']-2.5)<0.0000001, 'Refunds use their own creation date and currency');
check($data['paidValue']!==$data['refundValue'] && abs($paid['USD']-12.3)<0.0000001, 'Gross paid amounts remain separate from refunds');
