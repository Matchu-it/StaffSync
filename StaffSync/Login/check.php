<?php
require_once "db.php";

$stmt = $pdo->prepare("SELECT email, password_hash FROM users WHERE email = ?");
$stmt->execute(["jamesmatthew@gmail.com"]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    echo "User not found";
    exit;
}

echo "Matches 12345: " . (password_verify("12345", $user["password_hash"]) ? "YES" : "NO");