# Keyestudio Mini Car for MakeCode

Plugs the Keyestudio Mini Car (I2C driver board at 0x30, the car from
`keyestudio2019/MiniCar`) into Microsoft's **micro:bit Robot** extension, so
students get its blocks, line-follow assist, 5x5 debug display and web
simulator. A small **Mini Car** category adds what the Robot blocks don't cover.

## Use as an extension

1. Push this folder to a GitHub repo.
2. In https://makecode.microbit.org, open **Extensions** and paste the repo URL.
3. The Robot extension is pulled in automatically.

## Start every program with

```blocks
robot.keyestudioMiniCar.start()
```

## What comes from the Robot category

Tank and steer driving, stop, obstacle distance and events, line detection and
events, `robot set color` (both headlights), `robot arm 0 open %` (servo on P2),
tones, radio remote control, simulator.

## What the Mini Car category adds

| Group | Blocks |
| --- | --- |
| IR Remote | on button pressed/released (button grid), last button, button code, data received, ready-made "drive with IR remote" |
| Headlights | left / right / both color picker, RGB values, off |
| Light Sensors | left or right light level, light difference (left - right) |
| Line Sensors | raw 0/1 reading for calibration |
| Servo | set servo angle 0 to 180 |
| Setup (more...) | swap motors, reverse a motor, minimum motor power, line sensor polarity |

## Pin map

| Part | Pins |
| --- | --- |
| Motors, RGB LEDs | I2C 0x30 |
| Line sensors | P12 left, P13 right |
| Ultrasonic | P14 trig, P15 echo |
| Light sensors | P1 left, P0 right |
| Servo | P2 |
| IR receiver | P16 |

## First-day calibration

1. Run `robot motor tank 50 50`. If the car spins, use **reverse motor**. If it
   turns the wrong way when steering, use **swap motors**.
2. Hold the car over black and white with the **line sensor raw value** block
   on the screen. If black reads 0, add **line sensors read black as 0 (low)**.
3. If the wheels hum but don't move at low speed, raise **minimum motor power**.

## IR remote

The receiver on P16 turns on automatically the first time an IR block runs.
The quickest demo is one block in `on start`:

```blocks
robot.keyestudioMiniCar.start()
minicar.driveWithIrRemote(60)
```

Hold an arrow to drive; let go or press OK to stop. For custom programs use
`on IR button ... pressed/released`. Button codes match the Keyestudio
17-key remote (address 0x00). Another NEC remote can be read with the
`IR button` block, but the decoder assumes a 0x00 address.

The decoder is adapted from MakerBit IR Receiver
(github.com/1010Technologies/pxt-makerbit-ir-receiver, MIT, Roger Wagner).

## Notes

- `start` disables music output on P0 so the right light sensor reads
  correctly. On micro:bit V2 sound still plays on the built-in speaker. On V1
  the car is silent.
- License: MIT
