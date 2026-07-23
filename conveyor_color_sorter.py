from machine import Pin, PWM
import time

# ==========================================
# CONVEYOR COLOR SORTER - ESP32-WROOM
# Belt is BLACK (background)
# Sorts BLUE (left bin) and GREEN (right bin)
# Belt + servo activate only when color is detected
# ==========================================

# ---------- Color sensor (TCS3200) ----------
S2  = Pin(16, Pin.OUT)
S3  = Pin(17, Pin.OUT)
OUT = Pin(4,  Pin.IN)

# ---------- Servo ----------
servo = PWM(Pin(13), freq=50)

# ---------- L298N conveyor motor ----------
IN1 = Pin(14, Pin.OUT)
IN2 = Pin(27, Pin.OUT)

# ---------- Servo positions (0-120° range) ----------
NEUTRAL   = 60    # center of 0-120 range
BLUE_BIN  = 120   # RIGHT side - gives way for BLUE
GREEN_BIN = 0     # LEFT side  - gives way for GREEN

BIN_ANGLE = {
    "BLUE":  BLUE_BIN,
    "GREEN": GREEN_BIN,
}

# ---------- Timing ----------
BELT_RUN_MS = 2000   # belt runs 2 seconds after detection
DEBOUNCE_MS = 1500   # ignore same color for 1.5 sec after sorting

# ---------- Helpers ----------
def servo_angle(deg):
    deg = max(0, min(120, deg))
    duty = 1638 + (8192 - 1638) * deg // 120
    servo.duty_u16(duty)

def servo_release():
    # Stop sending PWM signal so servo can rest (no humming/heat/drain)
    servo.duty_u16(0)

def belt_run():
    IN1.value(1); IN2.value(0)

def belt_stop():
    IN1.value(0); IN2.value(0)

def read_freq(timeout_us=100000):
    start = time.ticks_us()
    while OUT.value() == 1:
        if time.ticks_diff(time.ticks_us(), start) > timeout_us: return 0
    t1 = time.ticks_us()
    while OUT.value() == 0:
        if time.ticks_diff(time.ticks_us(), t1) > timeout_us: return 0
    t2 = time.ticks_us()
    while OUT.value() == 1:
        if time.ticks_diff(time.ticks_us(), t2) > timeout_us: return 0
    period = time.ticks_diff(time.ticks_us(), t1)
    return 1_000_000 / period if period > 0 else 0

def read_rgb():
    S2.value(0); S3.value(0); time.sleep_ms(50); r = read_freq()
    S2.value(1); S3.value(1); time.sleep_ms(50); g = read_freq()
    S2.value(0); S3.value(1); time.sleep_ms(50); b = read_freq()
    total = r + g + b
    if total == 0:
        return 0, 0, 0
    return (int(r/total*100), int(g/total*100), int(b/total*100))

def classify(rp, gp, bp):
    # Black belt reflects little - percentages roughly balanced when empty.
    # BLUE: strict to avoid over-triggering. GREEN: very permissive - catches easily.
    if bp >= 50 and bp > rp + 15 and bp > gp + 10:
        return "BLUE"
    if gp >= 28 and gp >= bp:
        return "GREEN"
    return None

# ---------- Startup ----------
servo_release()   # servo starts released (no spin at startup)
belt_stop()       # belt idle
print("Conveyor color sorter ready.")
print("Belt + servo activate when BLUE or GREEN detected.")

COOLDOWN_MS = 5000   # 5 sec cooldown after each sort (prevents re-triggers)
current_position = None   # unknown at startup

# ---------- Main loop ----------
try:
    while True:
        rp, gp, bp = read_rgb()
        color = classify(rp, gp, bp)
        print("R:", rp, "G:", gp, "B:", bp, "->", color or "empty")

        if color:
            target = BIN_ANGLE[color]

            # Move servo ONCE only if position needs to change
            if current_position != target:
                print(">>> Detected", color, "- servo spinning to", target)
                servo_angle(target)             # spin ONCE
                time.sleep_ms(500)              # wait to arrive
                servo_release()                 # release - no more spin
                current_position = target
            else:
                print(">>> Detected", color, "- servo already at", target, "(no spin)")

            # Run belt for 2 seconds
            belt_run()
            time.sleep_ms(BELT_RUN_MS)
            belt_stop()

            print("<<< Sort complete - cooling down 5 sec")
            time.sleep_ms(COOLDOWN_MS)
            print("Ready for next object")

        time.sleep_ms(200)

except KeyboardInterrupt:
    belt_stop()
    servo_release()
    print("Stopped.")
