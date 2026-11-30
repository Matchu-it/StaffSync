<?php
header("Content-Type: application/json");
session_start();

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method not allowed."]);
    exit;
}

require_once "db.php";

$input = json_decode(file_get_contents("php://input"), true);
if (!is_array($input)) {
    $input = $_POST;
}

$identifier = trim($input["user"] ?? $input["email"] ?? "");
$password   = $input["password"] ?? "";

if ($identifier === "" || $password === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "error" => "Enter your email/username and password."]);
    exit;
}

$stmt = $pdo->prepare(
    "SELECT id, email, username, password_hash, role FROM users WHERE email = ? OR username = ? LIMIT 1"
);
$stmt->execute([$identifier, $identifier]);
$user = $stmt->fetch();

$dummyHash = '$2y$10$KnhQPPZkvCWi6QX4vFSrx.Fr8ZfKMVlXjgO3qDDdMszOlbw6O.4vC';
$hash      = $user ? $user["password_hash"] : $dummyHash;
$valid     = password_verify($password, $hash);

if (!$user || !$valid) {
    http_response_code(401);
    echo json_encode(["success" => false, "error" => "Wrong password/email"]);
    exit;
}

$role = strtolower(trim((string) ($user["role"] ?? "user")));

session_regenerate_id(true);
$_SESSION["logged_in"] = true;
$_SESSION["user_id"]   = (int) $user["id"];
$_SESSION["username"]  = $user["username"];
$_SESSION["email"]     = $user["email"];
$_SESSION["role"]      = $role;

$redirect = ($role === "admin")
    ? "../admin/adminDash.html"
    : "../user/userDash.html"; // change to your user page path

echo json_encode([
    "success"  => true,
    "message"  => "Login successful.",
    "redirect" => $redirect,
    "user"     => [
        "id"       => (int) $user["id"],
        "email"    => $user["email"],
        "username" => $user["username"],
        "role"     => $role,
    ],
]);