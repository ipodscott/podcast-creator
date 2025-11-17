<?php
/**
 * Load Feed Script
 * Loads RSS feed XML from the server
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Only allow GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit();
}

try {
    $filename = isset($_GET['filename']) ? $_GET['filename'] : 'feed.xml';

    // Sanitize filename
    $filename = preg_replace('/[^a-zA-Z0-9_\-\.]/', '', $filename);
    if (!preg_match('/\.xml$/', $filename)) {
        $filename .= '.xml';
    }

    // Define feeds directory
    $feedsDir = __DIR__ . '/../feeds/';
    $filepath = $feedsDir . $filename;

    // Check if file exists
    if (!file_exists($filepath)) {
        throw new Exception('Feed file not found');
    }

    // Read file content
    $xml = file_get_contents($filepath);

    if ($xml === false) {
        throw new Exception('Failed to read feed file');
    }

    // Validate XML
    $doc = new DOMDocument();
    if (!@$doc->loadXML($xml)) {
        throw new Exception('Invalid XML in feed file');
    }

    // Return success response
    echo json_encode([
        'success' => true,
        'xml' => $xml,
        'filename' => $filename,
        'size' => filesize($filepath),
        'modified' => date('Y-m-d H:i:s', filemtime($filepath))
    ]);

} catch (Exception $e) {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
