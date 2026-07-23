/*
 * Conveyor Color Sorter
 * -----------------------------------------------------------
 * Hardware:
 *   - Arduino Uno / Nano
 *   - TCS3200 color sensor (S0..S3, OUT)
 *   - Servo #1  (sorter arm / diverter)
 *   - Servo #2  (conveyor gate or feeder, optional)
 *   - DC motor + L298N (conveyor belt drive)
 *
 * Behavior:
 *   1. Belt runs continuously.
 *   2. Color sensor reads the object passing under it.
 *   3. Sorter arm swings to the bin matching the detected color:
 *        RED   -> 30 deg
 *        GREEN -> 90 deg
 *        BLUE  -> 150 deg
 *        OTHER -> 0 deg  (reject / pass-through)
 */

#include <Servo.h>

// --- TCS3200 pins ---
const int S0 = 2;
const int S1 = 3;
const int S2 = 4;
const int S3 = 5;
const int SENSOR_OUT = 6;

// --- Servo pins ---
const int SORTER_PIN = 9;
const int GATE_PIN   = 10;

// --- Conveyor motor (L298N) ---
const int MOTOR_IN1 = 7;
const int MOTOR_IN2 = 8;
const int MOTOR_EN  = 11;   // PWM

Servo sorter;
Servo gate;

// Calibrate these against your own sensor + lighting.
// Values are raw pulse widths from TCS3200 (lower = more of that color).
struct ColorRange {
  int rMin, rMax;
  int gMin, gMax;
  int bMin, bMax;
  const char* name;
  int servoAngle;
};

ColorRange colors[] = {
  { 50, 110,  120, 200, 130, 210, "RED",   30 },
  {130, 210,   50, 110, 130, 210, "GREEN", 90 },
  {130, 210,  120, 200,  50, 110, "BLUE", 150 },
};
const int NUM_COLORS = sizeof(colors) / sizeof(colors[0]);

int readColor(int s2State, int s3State) {
  digitalWrite(S2, s2State);
  digitalWrite(S3, s3State);
  delay(50);
  return pulseIn(SENSOR_OUT, LOW, 50000);
}

void beltRun(int pwm) {
  digitalWrite(MOTOR_IN1, HIGH);
  digitalWrite(MOTOR_IN2, LOW);
  analogWrite(MOTOR_EN, pwm);
}

void beltStop() {
  analogWrite(MOTOR_EN, 0);
  digitalWrite(MOTOR_IN1, LOW);
  digitalWrite(MOTOR_IN2, LOW);
}

void setup() {
  Serial.begin(9600);

  pinMode(S0, OUTPUT);
  pinMode(S1, OUTPUT);
  pinMode(S2, OUTPUT);
  pinMode(S3, OUTPUT);
  pinMode(SENSOR_OUT, INPUT);

  // TCS3200 frequency scaling = 20%
  digitalWrite(S0, HIGH);
  digitalWrite(S1, LOW);

  pinMode(MOTOR_IN1, OUTPUT);
  pinMode(MOTOR_IN2, OUTPUT);
  pinMode(MOTOR_EN,  OUTPUT);

  sorter.attach(SORTER_PIN);
  gate.attach(GATE_PIN);
  sorter.write(0);
  gate.write(0);

  beltRun(180);   // start conveyor
  Serial.println("Conveyor color sorter ready.");
}

void loop() {
  int red   = readColor(LOW,  LOW);
  int green = readColor(HIGH, HIGH);
  int blue  = readColor(LOW,  HIGH);

  Serial.print("R="); Serial.print(red);
  Serial.print(" G="); Serial.print(green);
  Serial.print(" B="); Serial.println(blue);

  int matched = -1;
  for (int i = 0; i < NUM_COLORS; i++) {
    ColorRange c = colors[i];
    if (red   >= c.rMin && red   <= c.rMax &&
        green >= c.gMin && green <= c.gMax &&
        blue  >= c.bMin && blue  <= c.bMax) {
      matched = i;
      break;
    }
  }

  if (matched >= 0) {
    Serial.print("Detected: ");
    Serial.println(colors[matched].name);

    beltStop();
    sorter.write(colors[matched].servoAngle);
    delay(700);          // let the arm push the object
    sorter.write(0);     // return to neutral
    delay(300);
    beltRun(180);        // resume belt
  }

  delay(100);
}
