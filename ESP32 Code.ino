#include <WiFi.h>
#include <HTTPClient.h>

const char* ssid = "BIMSARA HOME VPN";
const char* password = "12345678";
const char* googleScriptURL = "https://script.google.com/macros/s/AKfycbxxRpqHoyzkuImhjt-0KVmwksUXcViT-eWdxN0mIVmVadStQhiIn3EDRiGyJmKsV7Rj/exec";

int count_value = 0;
int pendingCount = 0;
bool hasPending = false;
unsigned long lastRetryTime = 0;
const unsigned long retryInterval = 5000;

void setup() {
  Serial.begin(115200);
  Serial2.begin(9600, SERIAL_8N1, 16, 17); // RX=16, TX=17 (TX unused)

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi Connected!");
}

void loop() {
  // Handle serial input from Arduino
  if (Serial2.available()) {
    String received = Serial2.readStringUntil('\n');
    int newCount = received.toInt();

    if (newCount > 0 && newCount != count_value) {
      count_value = newCount;
      pendingCount = newCount;
      hasPending = true;
      sendToGoogleSheets(pendingCount);
    }
  }

  // Retry logic if failed before
  if (hasPending && millis() - lastRetryTime > retryInterval) {
    sendToGoogleSheets(pendingCount);
  }

  delay(100);
}

void sendToGoogleSheets(int count) {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    http.begin(googleScriptURL);
    http.addHeader("Content-Type", "application/json");

    float weight = count * 22.5;
    String payload = "{\"count\":" + String(count) + ",\"weight\":" + String(weight, 1) + "}";

    int response = http.POST(payload);
    http.end();

    if (response > 0) {
      Serial.print("Sent count ");
      Serial.print(count);
      Serial.print(", Response: ");
      Serial.println(response);
      hasPending = false;
    } else {
      Serial.print("Send failed, retrying. Response: ");
      Serial.println(response);
      hasPending = true;
      lastRetryTime = millis();
    }
  } else {
    Serial.println("WiFi disconnected, retrying...");
    WiFi.begin(ssid, password);
    lastRetryTime = millis();
  }
}
