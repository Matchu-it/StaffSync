<?php
header("Content-Type: application/json");
require_once __DIR__ . "/../Login/db.php";

try {
    $stmt = $pdo->query(
        "SELECT `id`, `user_id`, `full_name`, `email`, `status`, `created_at`
         FROM `applicants`
         WHERE `status` = 'deployed'
         ORDER BY `id` ASC"
    );
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "count" => count($rows),
        "data"  => $rows
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["error" => "Failed to load deployed applicants."]);
}