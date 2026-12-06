<?php
/* Modified for the generic Store Operations Hub public edition on 2026-12-05.
 * SPDX-License-Identifier: GPL-2.0-or-later */
/**
 * Workspace transaction contract checks with an in-memory wpdb adapter.
 * Run separately from the other test scripts: php -n tests/integration-workspace-test.php
 * This does not replace integration testing against WordPress and InnoDB.
 */
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
define('ABSPATH', __DIR__ . '/stub/');
function wp_strip_all_tags($value) { return strip_tags($value); }
function wp_json_encode($value, $flags = 0) { return json_encode($value, $flags | JSON_THROW_ON_ERROR); }
function wp_get_current_user() { return (object) ['ID' => 2, 'display_name' => 'Test administrator']; }
function wp_generate_uuid4() { static $n = 0; return sprintf('00000000-0000-4000-8000-%012d', ++$n); }
if (!defined('ARRAY_A')) { define('ARRAY_A', 'ARRAY_A'); }
class WP_REST_Response {
    public function __construct(public $data, public $status = 200, public $headers = []) {}
    public function get_data() { return $this->data; }
    public function get_status() { return $this->status; }
}
final class WorkspaceRequest {
    public function __construct(private string $method, private string $body = '', private string $contentType = 'application/json') {}
    public function get_method() { return $this->method; }
    public function get_body() { return $this->body; }
    public function get_header($key) { return strtolower($key) === 'content-type' ? $this->contentType : ''; }
}
final class TransactionDatabase {
    public string $prefix = 'test_';
    public array $row;
    public array $audit = [];
    public ?array $snapshot = null;
    public bool $failAudit = false;
    public bool $failCommit = false;
    public bool $raceOnStart = false;
    public int $transactions = 0;
    public int $rollbacks = 0;
    public function __construct() {
        $this->row = ['revision' => 0, 'payload' => json_encode(['records' => [], 'measurements' => [], 'decisions' => []]), 'updated_at' => '2026-01-01T00:00:00Z'];
    }
    public function get_row($query, $mode) {
        if (!str_contains($query, 'test_soh_ops_workspace')) { throw new RuntimeException('Unexpected read table'); }
        return $this->row;
    }
    public function get_results($query, $mode) {
        if (!str_contains($query, 'test_soh_ops_audit')) { throw new RuntimeException('Unexpected audit table'); }
        return array_slice(array_reverse($this->audit), 0, 100);
    }
    public function prepare($query, ...$arguments) { return ['query' => $query, 'arguments' => $arguments]; }
    public function query($query) {
        if ($query === 'START TRANSACTION') {
            if ($this->raceOnStart) { ++$this->row['revision']; $this->raceOnStart = false; }
            $this->snapshot = [$this->row, $this->audit];
            ++$this->transactions;
            return true;
        }
        if ($query === 'ROLLBACK') {
            if ($this->snapshot !== null) { [$this->row, $this->audit] = $this->snapshot; }
            $this->snapshot = null;
            ++$this->rollbacks;
            return true;
        }
        if ($query === 'COMMIT') {
            if ($this->failCommit) { return false; }
            $this->snapshot = null;
            return true;
        }
        if (is_array($query) && str_starts_with($query['query'], 'UPDATE test_soh_ops_workspace')) {
            if ($this->snapshot === null) { throw new RuntimeException('Write outside a transaction'); }
            [$payload, $updatedAt, $expectedRevision] = $query['arguments'];
            if ($this->row['revision'] !== $expectedRevision) { return 0; }
            $this->row = ['revision' => $expectedRevision + 1, 'payload' => $payload, 'updated_at' => $updatedAt];
            return 1;
        }
        throw new RuntimeException('Unexpected query');
    }
    public function insert($table, $row) {
        if ($table !== 'test_soh_ops_audit' || $this->snapshot === null) { throw new RuntimeException('Unexpected write'); }
        if ($this->failAudit) { return false; }
        $this->audit[] = $row;
        return 1;
    }
}
require __DIR__ . '/../includes/rules.php';
require __DIR__ . '/../includes/plugin.php';
$checks = 0;
function verify($condition, $label) {
    global $checks;
    if (!$condition) { throw new RuntimeException('FAIL ' . $label); }
    ++$checks;
    echo 'PASS ' . $label . PHP_EOL;
}
function freshDatabase() { return $GLOBALS['wpdb'] = new TransactionDatabase(); }
function saveRequest($revision = 0) {
    return new WorkspaceRequest('POST', json_encode(['revision' => $revision, 'command' => ['type' => 'saveRecord', 'record' => [
        'id' => '', 'title' => 'Review store report', 'module' => 'weekly', 'kind' => 'Proposal',
        'priority' => 'High', 'status' => 'Open', 'product' => 'All products', 'channel' => 'Operations',
        'owner' => 'Unassigned', 'date' => '2026-01-01', 'nextReview' => '', 'evidenceLevel' => 'Pending confirmation',
        'description' => '', 'hypothesis' => '', 'proposedChange' => 'Reconcile totals', 'rollbackPlan' => 'Discard draft',
        'successCriteria' => 'Totals reconcile', 'result' => '', 'riskImpact' => 2, 'riskLikelihood' => 2,
        'fields' => [], 'evidence' => [], 'createdAt' => '', 'updatedAt' => '',
    ]]]));
}
$db = freshDatabase();
$response = SOH_Ops_Plugin::workspace(new WorkspaceRequest('GET'));
verify($response->get_status() === 200 && $response->data['revision'] === 0 && $response->data['workspace']['records'] === [], 'Empty workspace can be read');
verify($response->headers['Cache-Control'] === 'no-store, private' && str_contains($response->headers['X-Robots-Tag'], 'noindex'), 'Workspace responses remain private and non-cacheable');
$response = SOH_Ops_Plugin::workspace(saveRequest());
verify($response->get_status() === 200 && $db->row['revision'] === 1 && count($response->data['workspace']['records']) === 1, 'Successful save increments revision and persists a record');
verify(count($db->audit) === 1 && $db->audit[0]['actor'] === 'Test administrator (WP #2)' && $db->snapshot === null, 'Successful save commits its server-authored audit entry');
$before = [$db->row, $db->audit];
$response = SOH_Ops_Plugin::workspace(saveRequest());
verify($response->get_status() === 409 && [$db->row, $db->audit] === $before && $db->transactions === 1, 'Stale revision is rejected before any transaction');
$db = freshDatabase(); $db->raceOnStart = true;
$response = SOH_Ops_Plugin::workspace(saveRequest());
verify($response->get_status() === 409 && $db->row['revision'] === 1 && $db->audit === [] && $db->rollbacks === 1, 'Concurrent change between read and update is preserved');
$db = freshDatabase(); $db->failAudit = true; $before = $db->row;
$response = SOH_Ops_Plugin::workspace(saveRequest());
verify($response->get_status() === 503 && $db->row === $before && $db->audit === [] && $db->rollbacks === 1, 'Failed audit insertion rolls back the workspace write');
$db = freshDatabase(); $db->failCommit = true; $before = $db->row;
$response = SOH_Ops_Plugin::workspace(saveRequest());
verify($response->get_status() === 503 && $db->row === $before && $db->audit === [] && $db->rollbacks === 1, 'Failed commit returns an error and requests rollback');
$db = freshDatabase();
verify(SOH_Ops_Plugin::workspace(new WorkspaceRequest('POST', str_repeat('x', 300001)))->get_status() === 413, 'Oversized payload is rejected');
verify(SOH_Ops_Plugin::workspace(new WorkspaceRequest('POST', '{}', 'text/plain'))->get_status() === 415, 'Non-JSON payload is rejected');
verify(SOH_Ops_Plugin::workspace(new WorkspaceRequest('POST', '{'))->get_status() === 400, 'Malformed JSON is rejected');
verify(SOH_Ops_Plugin::workspace(new WorkspaceRequest('POST', '{"revision":"0"}'))->get_status() === 400, 'String revision is rejected');
verify(SOH_Ops_Plugin::workspace(new WorkspaceRequest('POST', '{"revision":0,"command":{"type":"deleteEverything"}}'))->get_status() === 400, 'Unknown command is rejected');
verify($db->transactions === 0 && $db->row['revision'] === 0 && $db->audit === [], 'Rejected requests do not mutate workspace or audit');
echo "TOTAL: $checks transaction-contract checks passed\n";
