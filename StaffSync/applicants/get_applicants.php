<?php
header("Content-Type: application/json");
require_once "../Login/db.php";

try {
    $sql = "
        SELECT
            a.id,
            a.full_name,
            a.email,
            '' AS phone,
            COALESCE(jv.title, 'General Application') AS position,
            DATE(a.created_at) AS date_registered,
            CASE LOWER(a.status)
                WHEN 'active' THEN 'Pending'
                WHEN 'deployed' THEN 'Hired'
                WHEN 'rejected' THEN 'Rejected'
                ELSE 'Pending'
            END AS status
        FROM applicants a
        LEFT JOIN applications app ON app.applicant_id = a.id
        LEFT JOIN job_vacancies jv ON jv.id = app.vacancy_id
        ORDER BY a.id DESC
    ";

    $stmt = $pdo->query($sql);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode($rows);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(["error" => "Failed to load applicants"]);
}