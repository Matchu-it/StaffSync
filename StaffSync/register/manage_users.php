<?php
header("Content-Type: application/json");
session_start();

if (empty($_SESSION["logged_in"])) {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Unauthorized."]);
    exit;
}

require_once __DIR__ . "/../Login/db.php";

$method = $_SERVER["REQUEST_METHOD"];
$action = $_GET["action"] ?? "";

$rawBody = file_get_contents("php://input");
$input = json_decode($rawBody, true);
if (!is_array($input)) {
    $input = $_POST;
}
if ($action === "" && isset($input["action"])) {
    $action = (string) $input["action"];
}

$currentUserId = (int) ($_SESSION["user_id"] ?? 0);
$currentRole   = strtolower(trim((string) ($_SESSION["role"] ?? "")));

function requireAdmin(string $role): void
{
    if (strtolower($role) !== "admin") {
        http_response_code(403);
        echo json_encode([
            "success" => false,
            "error"   => "Only an admin account can manage user accounts.",
        ]);
        exit;
    }
}

try {
    if ($method === "GET" && $action === "list") {
        requireAdmin($currentRole);

        $stmt = $pdo->query(
            "SELECT id, email, username, role, contact, created_at FROM users WHERE LOWER(role) = 'user' ORDER BY id DESC"
        );
        echo json_encode([
            "success"    => true,
            "users"      => $stmt->fetchAll(),
            "can_manage" => true,
        ]);
        exit;
    }

    if ($method === "POST" && $action === "create") {
        requireAdmin($currentRole);

        $email    = trim((string) ($input["email"] ?? ""));
        $username = trim((string) ($input["username"] ?? ""));
        $role     = "user"; // Always create standard user accounts only
        $contact  = trim((string) ($input["contact"] ?? ""));
        $password = (string) ($input["password"] ?? "");

        if ($email === "" || $username === "" || $password === "") {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "error"   => "Email, username, and password are required.",
            ]);
            exit;
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "error"   => "Enter a valid email address.",
            ]);
            exit;
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $contactVal = $contact === "" ? null : $contact;

        $stmt = $pdo->prepare(
            "INSERT INTO users (email, username, password, password_hash, role, contact) VALUES (?, ?, ?, ?, ?, ?)"
        );
        $stmt->execute([$email, $username, $password, $hash, $role, $contactVal]);

        echo json_encode([
            "success" => true,
            "message" => "User account created.",
            "id"      => (int) $pdo->lastInsertId(),
        ]);
        exit;
    }

    if ($method === "POST" && $action === "update") {
        requireAdmin($currentRole);

        $id       = (int) ($input["id"] ?? 0);
        $email    = trim((string) ($input["email"] ?? ""));
        $username = trim((string) ($input["username"] ?? ""));
        $role     = "user"; // Keep/enforce standard user role only
        $contact  = trim((string) ($input["contact"] ?? ""));
        $password = (string) ($input["password"] ?? "");

        if ($id <= 0 || $email === "" || $username === "") {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "error"   => "ID, email, and username are required.",
            ]);
            exit;
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "error"   => "Enter a valid email address.",
            ]);
            exit;
        }

        $targetStmt = $pdo->prepare("SELECT role FROM users WHERE id = ?");
        $targetStmt->execute([$id]);
        $targetRow = $targetStmt->fetch();

        if (!$targetRow) {
            http_response_code(404);
            echo json_encode(["success" => false, "error" => "User not found."]);
            exit;
        }

        if (strtolower((string) $targetRow["role"]) === "admin") {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "error"   => "Admin accounts cannot be edited here.",
            ]);
            exit;
        }

        $contactVal = $contact === "" ? null : $contact;

        if ($password !== "") {
            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare(
                "UPDATE users SET email = ?, username = ?, password = ?, password_hash = ?, role = ?, contact = ? WHERE id = ?"
            );
            $stmt->execute([$email, $username, $password, $hash, $role, $contactVal, $id]);
        } else {
            $stmt = $pdo->prepare(
                "UPDATE users SET email = ?, username = ?, role = ?, contact = ? WHERE id = ?"
            );
            $stmt->execute([$email, $username, $role, $contactVal, $id]);
        }

        echo json_encode([
            "success" => true,
            "message" => "User account updated.",
        ]);
        exit;
    }

    if ($method === "POST" && $action === "delete") {
        requireAdmin($currentRole);

        $id = (int) ($input["id"] ?? 0);

        if ($id <= 0) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Invalid user ID."]);
            exit;
        }

        if ($id === $currentUserId) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "error"   => "You cannot delete the account you are currently logged into.",
            ]);
            exit;
        }

        $targetStmt = $pdo->prepare("SELECT role FROM users WHERE id = ?");
        $targetStmt->execute([$id]);
        $targetRole = strtolower((string) $targetStmt->fetchColumn());

        if ($targetRole === "") {
            http_response_code(404);
            echo json_encode(["success" => false, "error" => "User not found."]);
            exit;
        }

        if ($targetRole === "admin") {
            http_response_code(403);
            echo json_encode([
                "success" => false,
                "error"   => "Admin accounts cannot be deleted.",
            ]);
            exit;
        }

        $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
        $stmt->execute([$id]);

        echo json_encode([
            "success" => true,
            "message" => "User account deleted.",
        ]);
        exit;
    }

    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Invalid action."]);
} catch (PDOException $e) {
    if ((int) $e->getCode() === 23000) {
        http_response_code(409);
        echo json_encode([
            "success" => false,
            "error"   => "That email or username is already in use.",
        ]);
        exit;
    }

    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database error."]);
}