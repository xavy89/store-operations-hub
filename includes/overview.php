<?php
/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
if (!defined('ABSPATH')) { exit; }

/** A bounded report from this installation's WooCommerce order objects. */
final class SOH_Ops_Overview {
    private const MAX_ROWS = 1000;
    private const WINDOWS = [1, 7, 30];

    public static function serve($request) {
        if (!function_exists('wc_get_orders') || !function_exists('wc_get_order')) {
            return SOH_Ops_Plugin::reply(['error' => 'WooCommerce is unavailable in this installation.'], 503);
        }
        $input = $request->get_param('days') ?? '7';
        if (!is_scalar($input) || !in_array((string) $input, array_map('strval', self::WINDOWS), true)) {
            return SOH_Ops_Plugin::reply(['error' => 'Choose today, 7 days or 30 days.'], 400);
        }
        $days = (int) $input;
        $now = current_datetime();
        $cache_key = 'soh_ops_010a1_' . $days . '_' . $now->format('Ymd');
        $cached = get_transient($cache_key);
        if (is_array($cached) && $request->get_param('refresh') !== '1') {
            return SOH_Ops_Plugin::reply($cached);
        }
        try {
            $report = self::report($days, $now);
            set_transient($cache_key, $report, 120);
            return SOH_Ops_Plugin::reply($report);
        } catch (LengthException $e) {
            return SOH_Ops_Plugin::reply(['error' => 'This period exceeds the reporting limit. Choose a shorter period to see complete figures.'], 422);
        } catch (Throwable $e) {
            return SOH_Ops_Plugin::reply(['error' => 'The store report could not be completed. Try again to load all figures.'], 503);
        }
    }

    private static function ids(array $args): array {
        $ids = wc_get_orders(array_merge($args, [
            'return' => 'ids', 'limit' => self::MAX_ROWS + 1,
            'paginate' => false, 'orderby' => 'ID', 'order' => 'ASC',
        ]));
        if (!is_array($ids)) {
            throw new RuntimeException('Order data unavailable.');
        }
        if (count($ids) > self::MAX_ROWS) {
            throw new LengthException('Period exceeds reporting limit.');
        }
        return $ids;
    }

    /** Aggregate by currency. One unit in this accumulator is one millionth of a currency unit. */
    private static function add_money(array &$buckets, string $currency, $amount): void {
        if (!$currency || !is_numeric($amount)) {
            throw new UnexpectedValueException('Incomplete currency or amount.');
        }
        $units = (int) round((float) $amount * 1000000);
        $buckets[$currency] = ($buckets[$currency] ?? 0) + $units;
    }

    private static function totals(array $buckets): array {
        if (!$buckets) {
            $buckets[get_woocommerce_currency()] = 0;
        }
        ksort($buckets);
        $rows = [];
        foreach ($buckets as $currency => $units) {
            $rows[] = ['currency' => $currency, 'value' => $units / 1000000];
        }
        return $rows;
    }

    public static function report(int $days, DateTimeImmutable $now): array {
        $start = $now->setTime(0, 0)->modify('-' . ($days - 1) . ' days');
        $range = $start->getTimestamp() . '...' . $now->getTimestamp();
        $zone = $now->getTimezone();
        $counts = [];
        for ($i = 0; $i < $days; $i++) {
            $counts[$start->modify('+' . $i . ' days')->format('Y-m-d')] = 0;
        }

        $paid = [];
        $statuses = array_values(array_diff(array_keys(wc_get_order_statuses()), ['wc-cancelled', 'wc-failed', 'wc-pending', 'wc-checkout-draft']));
        foreach (self::ids(['type' => 'shop_order', 'date_paid' => $range, 'status' => $statuses]) as $id) {
            $order = wc_get_order($id);
            if (!$order) { throw new RuntimeException('Order changed while reading.'); }
            $date = $order->get_date_paid('edit');
            if (!$date || $date->getTimestamp() < $start->getTimestamp() || $date->getTimestamp() > $now->getTimestamp()) { continue; }
            $day = (new DateTimeImmutable('@' . $date->getTimestamp()))->setTimezone($zone)->format('Y-m-d');
            $counts[$day]++;
            self::add_money($paid, $order->get_currency(), $order->get_total());
        }

        $refunded = [];
        $refund_count = 0;
        foreach (self::ids(['type' => 'shop_order_refund', 'date_created' => $range]) as $id) {
            $refund = wc_get_order($id);
            if (!$refund || !is_callable([$refund, 'get_amount'])) { throw new RuntimeException('Refund changed while reading.'); }
            $date = $refund->get_date_created('edit');
            if (!$date || $date->getTimestamp() < $start->getTimestamp() || $date->getTimestamp() > $now->getTimestamp()) { continue; }
            self::add_money($refunded, $refund->get_currency(), abs((float) $refund->get_amount()));
            $refund_count++;
        }
        $daily = [];
        foreach ($counts as $date => $orders) { $daily[] = ['date' => $date, 'orders' => $orders]; }
        return [
            'start' => $start->format('Y-m-d'), 'end' => $now->format('Y-m-d'),
            'timezone' => $zone->getName(), 'observedAt' => $now->format(DATE_ATOM),
            'source' => home_url(), 'environment' => wp_get_environment_type(),
            'paidCount' => array_sum($counts), 'paidValue' => self::totals($paid),
            'refundCount' => $refund_count, 'refundValue' => self::totals($refunded),
            'daily' => $daily,
        ];
    }
}
