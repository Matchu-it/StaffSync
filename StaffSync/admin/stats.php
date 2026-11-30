<?php
// Sends the dashboard numbers and upcoming interviews. Only for logged-in users.
header("Content-Type: application/json");
session_start();

// ------------------------------------------------------------------
// TESTING SWITCH
//   false = anyone can load the dashboard data (use ONLY on your own PC)
//   true  = only logged-in users can (set this to true before going online)
// ------------------------------------------------------------------
$REQUIRE_LOGIN = true;

if ($REQUIRE_LOGIN && empty($_SESSION["user_id"])) {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Not logged in."]);
    exit;
}

// Uses the db.php that lives in the login folder (one folder up, then into "login").
// If your login folder has a different name, change "login" below.
require __DIR__ . "/../login/db.php";

$counts = $pdo->query("
    SELECT
      (SELECT COUNT(*) FROM applicants    WHERE status = 'active')   AS applicants,
      (SELECT COUNT(*) FROM employees)                               AS employees,
      (SELECT COUNT(*) FROM applicants    WHERE status = 'deployed') AS deployed,
      (SELECT COUNT(*) FROM job_vacancies WHERE status = 'open')     AS vacancies,
      (SELECT COUNT(*) FROM applications  WHERE status = 'pending')  AS pending
")->fetch();

$interviews = $pdo->query("
    SELECT i.id, a.full_name AS applicant, v.title AS vacancy,
           i.scheduled_at, i.location
    FROM interviews i
    JOIN applicants a ON a.id = i.applicant_id
    LEFT JOIN job_vacancies v ON v.id = i.vacancy_id
    WHERE i.status = 'scheduled' AND i.scheduled_at >= NOW()
    ORDER BY i.scheduled_at ASC
    LIMIT 10
")->fetchAll();

echo json_encode([
    "success"    => true,
    "counts"     => array_map("intval", $counts),
    "interviews" => $interviews,
]);
