/**
 * Keyestudio Mini Car driver for the microsoft/microbit-robot extension.
 *
 * Hardware map (from keyestudio2019/MiniCar):
 *   I2C coprocessor at 0x30, single-byte registers, value 0-255
 *     Motor A: 0x02 forward PWM, 0x01 backward PWM
 *     Motor B: 0x03 forward PWM, 0x04 backward PWM
 *     RGB LEDs (inverted, 0 = full on, 255 = off)
 *       left : R 0x09, G 0x0A, B 0x05
 *       right: R 0x08, G 0x07, B 0x06
 *   Line sensors: P12 (left), P13 (right), digital
 *   Ultrasonic:   P14 trig, P15 echo
 *   Light (LDR):  P1 (left), P0 (right), analog
 *   Servo:        P2
 *   IR receiver:  P16
 */
namespace robot {
    export const MINICAR_I2C_ADDRESS = 0x30

    const MOTOR_A_FWD = 0x02
    const MOTOR_A_BACK = 0x01
    const MOTOR_B_FWD = 0x03
    const MOTOR_B_BACK = 0x04

    export const MINICAR_LEFT_LED_REGS = [0x09, 0x0a, 0x05]
    export const MINICAR_RIGHT_LED_REGS = [0x08, 0x07, 0x06]

    export function minicarWriteReg(reg: number, value: number) {
        const buf = pins.createBuffer(2)
        buf[0] = reg
        buf[1] = Math.clamp(0, 255, Math.round(value))
        pins.i2cWriteBuffer(MINICAR_I2C_ADDRESS, buf)
    }

    export function minicarWriteLed(regs: number[], red: number, green: number, blue: number) {
        // LEDs are active low: 255 - value
        minicarWriteReg(regs[0], 255 - red)
        minicarWriteReg(regs[1], 255 - green)
        minicarWriteReg(regs[2], 255 - blue)
    }

    export class KeyestudioMiniCarRobot extends robots.Robot {
        /** Motor A drives the left wheel unless swapped */
        swapMotors = false
        reverseLeft = false
        reverseRight = false
        /** Lowest PWM (0-255) that actually turns the wheels; 0 disables */
        minPwm = 0
        readonly lines: drivers.DigitalPinLineDetectors

        constructor() {
            super(0x4b534d43) // "KSMC", unique product id
            this.sonar = new drivers.SR04Sonar(DigitalPin.P15, DigitalPin.P14)
            // true: sensor outputs 1 over a black line. Flip with minicar.setLineSensorPolarity
            this.lines = new drivers.DigitalPinLineDetectors(
                DigitalPin.P12,
                DigitalPin.P13,
                true
            )
            this.lineDetectors = this.lines
            this.arms = [new drivers.ServoArm(0, 180, AnalogPin.P2)]
            this.maxLineSpeed = 30
        }

        start() {
            // keep music off P0 so the right light sensor reads correctly (V2 still uses its speaker)
            pins.setAudioPinEnabled(false)
            this.motorRun(0, 0)
            this.headlightsSetColor(0, 0, 0)
        }

        private toPwm(speed: number): number {
            const s = Math.abs(speed)
            if (s < 1) return 0
            const lo = Math.clamp(0, 255, this.minPwm)
            return Math.round(Math.map(Math.min(s, 100), 0, 100, lo, 255))
        }

        private drive(fwdReg: number, backReg: number, speed: number) {
            const pwm = this.toPwm(speed)
            if (speed >= 0) {
                minicarWriteReg(backReg, 0)
                minicarWriteReg(fwdReg, pwm)
            } else {
                minicarWriteReg(fwdReg, 0)
                minicarWriteReg(backReg, pwm)
            }
        }

        motorRun(left: number, right: number): void {
            if (this.reverseLeft) left = -left
            if (this.reverseRight) right = -right
            const a = this.swapMotors ? right : left
            const b = this.swapMotors ? left : right
            this.drive(MOTOR_A_FWD, MOTOR_A_BACK, a)
            this.drive(MOTOR_B_FWD, MOTOR_B_BACK, b)
        }

        headlightsSetColor(red: number, green: number, blue: number): void {
            minicarWriteLed(MINICAR_LEFT_LED_REGS, red, green, blue)
            minicarWriteLed(MINICAR_RIGHT_LED_REGS, red, green, blue)
        }
    }

    /**
     * Keyestudio Mini Car (I2C driver at 0x30)
     */
    //% fixedInstance whenUsed block="keyestudio mini car" weight=95
    export const keyestudioMiniCar = new RobotDriver(new KeyestudioMiniCarRobot())
}
