<?php
// ================================
// BASIC HARDENING (production-safe)
// ================================
error_reporting(E_ALL);
ini_set('display_errors', 1);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// ================================
// DATABASE CONFIG
// ================================
$host = '127.0.0.1:3306';
$dbname = 'u169259009_somaniclinic';
$username = 'u169259009_somaniclinic';
$password = 'Aspade@123';

try {
    $pdo = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=utf8mb4",
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'DB connection failed'
    ]);
    exit;
}

// ================================
// ROUTING
// ================================
$method = $_SERVER['REQUEST_METHOD'];

/**
 * ------------------------------------------------
 * GET : Fetch appointments by date
 * ------------------------------------------------
 */
if ($method === 'GET') {

    $date = $_GET['date'] ?? date('Y-m-d');

    try {
        $stmt = $pdo->prepare("
            SELECT 
                a.id,
                a.appointment_date,
                a.appointment_hour,
                a.appointment_status,
                d.doctor_name,
                p.patient_name,
                p.whatsapp_number
            FROM appointments a
            INNER JOIN doctors d ON d.id = a.doctor_id
            INNER JOIN patients p ON p.id = a.patient_id
            WHERE a.appointment_date = ?
            ORDER BY a.appointment_hour ASC
        ");

        $stmt->execute([$date]);

        echo json_encode([
            'success' => true,
            'data' => $stmt->fetchAll()
        ]);
        exit;

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => $e->getMessage()
        ]);
        exit;
    }
}

/**
 * ------------------------------------------------
 * PUT : Update appointment status
 * ------------------------------------------------
 */
if ($method === 'PUT') {

    $payload = json_decode(file_get_contents('php://input'), true);

    if (!$payload || empty($payload['id']) || empty($payload['status'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Invalid payload'
        ]);
        exit;
    }

    $id = (int) $payload['id'];
    $status = strtoupper(trim($payload['status']));

    $allowed = ['BOOKED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
    if (!in_array($status, $allowed, true)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Invalid status'
        ]);
        exit;
    }

    try {
        // Important: avoid collation issues by NOT comparing strings unnecessarily
        $stmt = $pdo->prepare("
            UPDATE appointments
            SET appointment_status = ?
            WHERE id = ?
        ");
        $stmt->execute([$status, $id]);

        echo json_encode([
            'success' => true,
            'message' => 'Status updated'
        ]);
        exit;

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'success' => false,
            'message' => $e->getMessage()
        ]);
        exit;
    }
}

// ================================
// FALLBACK
// ================================
http_response_code(405);
echo json_encode([
    'success' => false,
    'message' => 'Method not allowed'
]);
