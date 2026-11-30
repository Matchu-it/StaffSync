<?php
// Checks the submitted credentials against the database.
header("Content-Type: application/json");
session_start();

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method not allowed."]);
    exit;
}

require "db.php";

$input      = json_decode(file_get_contents("php://input"), true) ?? [];
$identifier = trim($input["user"] ?? "");
$password   = $input["password"] ?? "";

if ($identifier === "" || $password === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Enter your email/username and password."]);
    exit;
}

// The "Email/Username" field can hold either one.
$stmt = $pdo->prepare("SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1");
$stmt->execute([$identifier, $identifier]);
$user = $stmt->fetch();

// Compare against a dummy hash when the user doesn't exist, so response time
// doesn't reveal which emails/usernames are registered.
$dummyHash = '$2y$10$KnhQPPZkvCWi6QX4vFSrx.Fr8ZfKMVlXjgO3qDDdMszOlbw6O.4vC';
$hash      = $user ? $user["password_hash"] : $dummyHash;
$valid     = password_verify($password, $hash);

if (!$user || !$valid) {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Wrong password/email"]);
    exit;
}

// Success: remember the user in the session so other pages can check login.
session_regenerate_id(true);
$_SESSION["user_id"]  = $user["id"];
$_SESSION["username"] = $user["username"];

echo json_encode([
    "success" => true,
    "message" => "Login successful.",
    "user"    => ["id" => $user["id"], "email" => $user["email"], "username" => $user["username"]],
]);