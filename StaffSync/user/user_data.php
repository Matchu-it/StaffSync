<?php
header("Content-Type: application/json");
session_start();

if (empty($_SESSION["logged_in"])) {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Unauthorized."]);
    exit;
}

require_once __DIR__ . "/../Login/db.php";

$userId = (int) ($_SESSION["user_id"] ?? 0);

try {
    $userStmt = $pdo->prepare(
        "SELECT id, email, username, role, contact, created_at FROM users WHERE id = ? LIMIT 1"
    );
    $userStmt->execute([$userId]);
    $user = $userStmt->fetch();

    if (!$user) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "User not found."]);
        exit;
    }

    // Find matching applicant row via user_id (if added) or email
    $applicantId = null;
    $applicantStatus = "active";

    $hasUserIdCol = false;
    $colCheck = $pdo->query("SHOW COLUMNS FROM applicants LIKE 'user_id'");
    if ($colCheck && $colCheck->fetch()) {
        $hasUserIdCol = true;
    }

    if ($hasUserIdCol) {
        $appUserStmt = $pdo->prepare(
            "SELECT id, status FROM applicants WHERE user_id = ? OR LOWER(email) = LOWER(?) ORDER BY id ASC LIMIT 1"
        );
        $appUserStmt->execute([$userId, (string) $user["email"]]);
    } else {
        $appUserStmt = $pdo->prepare(
            "SELECT id, status FROM applicants WHERE LOWER(email) = LOWER(?) ORDER BY id ASC LIMIT 1"
        );
        $appUserStmt->execute([(string) $user["email"]]);
    }

    $applicant = $appUserStmt->fetch();
    if ($applicant) {
        $applicantId = (int) $applicant["id"];
        $applicantStatus = (string) ($applicant["status"] ?? "active");
    }

    // Open vacancies count
    $vacanciesCount = (int) $pdo->query(
        "SELECT COUNT(*) FROM job_vacancies WHERE status = 'open'"
    )->fetchColumn();

    $applicationsCount = 0;
    $pendingCount = 0;
    $interviewsCount = 0;
    $interviews = [];

    if ($applicantId !== null) {
        $appsStmt = $pdo->prepare(
            "SELECT COUNT(*) AS total_apps,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_apps
             FROM applications
             WHERE applicant_id = ?"
        );
        $appsStmt->execute([$applicantId]);
        $appSummary = $appsStmt->fetch() ?: [];
        $applicationsCount = (int) ($appSummary["total_apps"] ?? 0);
        $pendingCount = (int) ($appSummary["pending_apps"] ?? 0);

        $intStmt = $pdo->prepare(
            "SELECT i.id, i.scheduled_at, i.location, i.status, j.title AS position
             FROM interviews i
             LEFT JOIN job_vacancies j ON i.vacancy_id = j.id
             WHERE i.applicant_id = ? AND i.status = 'scheduled'
             ORDER BY i.scheduled_at ASC"
        );
        $intStmt->execute([$applicantId]);
        $rows = $intStmt->fetchAll();
        $interviewsCount = count($rows);

        foreach ($rows as $row) {
            $interviews[] = [
                "position" => $row["position"] ?: "Scheduled Interview",
                "schedule" => $row["scheduled_at"] . ($row["location"] ? " — " . $row["location"] : ""),
            ];
        }
    }

    echo json_encode([
        "success" => true,
        "user" => $user,
        "stats" => [
            "applications" => $applicationsCount,
            "pending" => $pendingCount,
            "interviews" => $interviewsCount,
            "vacancies" => $vacanciesCount,
            "status" => ucfirst($applicantStatus),
        ],
        "interviews" => $interviews,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database error."]);
}