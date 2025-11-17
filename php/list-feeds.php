<?php
/**
 * List Feeds Script
 * Lists all available feed files on the server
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
    // Define feeds directory
    $feedsDir = __DIR__ . '/../feeds/';

    // Check if directory exists
    if (!is_dir($feedsDir)) {
        echo json_encode([
            'success' => true,
            'feeds' => [],
            'count' => 0
        ]);
        exit();
    }

    // Get all XML files
    $files = glob($feedsDir . '*.xml');

    $feeds = [];
    foreach ($files as $file) {
        $feeds[] = [
            'filename' => basename($file),
            'size' => filesize($file),
            'modified' => date('Y-m-d H:i:s', filemtime($file)),
            'modified_timestamp' => filemtime($file)
        ];
    }

    // Sort by modified date (newest first)
    usort($feeds, function($a, $b) {
        return $b['modified_timestamp'] - $a['modified_timestamp'];
    });

    // Remove timestamp from response
    foreach ($feeds as &$feed) {
        unset($feed['modified_timestamp']);
    }

    echo json_encode([
        'success' => true,
        'feeds' => $feeds,
        'count' => count($feeds)
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
