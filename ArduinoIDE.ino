#include <Wire.h>
#include <LiquidCrystal_I2C.h>

// LCD: I2C address is 0x27, size 16x2
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Pin definitions
const int ldrPin = A0;
const int laserPin = 9;
const int buttonPin = 2;

int count_value = 0;
int laserThreshold = 400;
bool wasBlocked = false;
unsigned long blockStartTime = 0;
const unsigned long minBlockingTime = 2000; // milliseconds

void setup() {
  pinMode(laserPin, OUTPUT);
  pinMode(buttonPin, INPUT_PULLUP);
  digitalWrite(laserPin, HIGH);  // Laser ON

  Serial.begin(9600);  // For ESP32 communication

  lcd.init();
  lcd.backlight();
  lcd.setCursor(0, 0);
  lcd.print("Tea Bag Counter");
  lcd.setCursor(0, 1);
  lcd.print("Waiting for Btn");
}

void loop() {
  int ldrValue = analogRead(ldrPin);
  bool isBlocked = ldrValue > laserThreshold;

  if (isBlocked) {
    if (!wasBlocked) {
      wasBlocked = true;
      blockStartTime = millis();
    }
  } else {
    if (wasBlocked) {
      if (millis() - blockStartTime >= minBlockingTime) {
        count_value++;

        // Update LCD with current count
        lcd.clear();
        lcd.setCursor(0, 0);
        lcd.print("Count:");
        lcd.print(count_value);
        lcd.setCursor(0, 1);
        lcd.print("Waiting for Btn");
      }
      wasBlocked = false;
    }
  }

  // Send count to ESP32 on button press
  if (digitalRead(buttonPin) == LOW) {
    delay(200); // debounce
    Serial.println(count_value);

    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Sent to ESP32");
    lcd.setCursor(0, 1);
    lcd.print("Count: ");
    lcd.print(count_value);

    count_value = 0;  // Reset count
    delay(1000);
    lcd.clear();
    lcd.setCursor(0, 0);
    lcd.print("Tea Bag Counter");
    lcd.setCursor(0, 1);
    lcd.print("Waiting for Btn");
  }

  delay(50);
}
