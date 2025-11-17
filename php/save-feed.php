<?php
/**
 * Save Feed Script
 * Saves RSS feed XML to the server
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit();
}

try {
    // Get JSON input
    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    if (!isset($data['xml']) || empty($data['xml'])) {
        throw new Exception('No XML data provided');
    }

    $xml = $data['xml'];
    $filename = isset($data['filename']) ? $data['filename'] : 'feed.xml';

    // Sanitize filename
    $filename = preg_replace('/[^a-zA-Z0-9_\-\.]/', '', $filename);
    if (!preg_match('/\.xml$/', $filename)) {
        $filename .= '.xml';
    }

    // Define save directory (adjust path as needed)
    $saveDir = __DIR__ . '/../feeds/';

    // Create directory if it doesn't exist
    if (!is_dir($saveDir)) {
        if (!mkdir($saveDir, 0755, true)) {
            throw new Exception('Failed to create feeds directory');
        }
    }

    $filepath = $saveDir . $filename;

    // Validate XML before saving
    $doc = new DOMDocument();
    if (!@$doc->loadXML($xml)) {
        throw new Exception('Invalid XML format');
    }

    // Create backup if file exists
    if (file_exists($filepath)) {
        $backupDir = $saveDir . 'backups/';
        if (!is_dir($backupDir)) {
            mkdir($backupDir, 0755, true);
        }

        $backupFilename = pathinfo($filename, PATHINFO_FILENAME) . '_' . date('Y-m-d_H-i-s') . '.xml';
        copy($filepath, $backupDir . $backupFilename);
    }

    // Save the file
    if (file_put_contents($filepath, $xml) === false) {
        throw new Exception('Failed to save file');
    }

    // Return success response
    echo json_encode([
        'success' => true,
        'message' => 'Feed saved successfully',
        'filename' => $filename,
        'path' => $filepath,
        'size' => filesize($filepath)
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
