<?php
// Database configuration
define('DB_HOST', '127.0.0.1:3306');
define('DB_NAME', 'u169259009_somaniclinic');
define('DB_USER', 'u169259009_somaniclinic');
define('DB_PASS', 'Aspade@123');

// Security settings
define('SESSION_TIMEOUT', 3600); // 1 hour

// Initialize database connection
function getDB() {
    try {
        $pdo = new PDO(
            "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ]
        );
        return $pdo;
    } catch(PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database connection failed']);
        exit;
    }
}

// Start session
session_start();

// Check authentication
function checkAuth() {
    if (!isset($_SESSION['user_id']) || !isset($_SESSION['last_activity'])) {
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Not authenticated']);
        exit;
    }
    
    // Check session timeout
    if (time() - $_SESSION['last_activity'] > SESSION_TIMEOUT) {
        session_destroy();
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => 'Session expired']);
        exit;
    }
    
    $_SESSION['last_activity'] = time();
}

// Log audit event
function logAudit($pdo, $eventType, $referenceId, $referenceTable, $description) {
    $stmt = $pdo->prepare("
        INSERT INTO system_audit_logs 
        (event_type, reference_id, reference_table, event_description) 
        VALUES (?, ?, ?, ?)
    ");
    $stmt->execute([$eventType, $referenceId, $referenceTable, $description]);
}

// CORS headers
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}
?>