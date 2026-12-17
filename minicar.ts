enum MiniCarHeadlight {
    //% block="left"
    Left = 0,
    //% block="right"
    Right = 1,
    //% block="both"
    Both = 2
}

enum MiniCarSide {
    //% block="left"
    Left = 0,
    //% block="right"
    Right = 1
}

enum MiniCarLinePolarity {
    //% block="1 (high)"
    High = 1,
    //% block="0 (low)"
    Low = 0
}

/**
 * Extra blocks for the Keyestudio Mini Car.
 * Driving, obstacles, lines and arm come from the Robot category.
 */
//% color="#AA278D" weight=90 icon="\uf1b9" block="Mini Car"
//% groups='["IR Remote", "Headlights", "Light Sensors", "Line Sensors", "Servo", "Setup"]'
namespace minicar {
    function car(): robot.KeyestudioMiniCarRobot {
        return robot.keyestudioMiniCar.robot as robot.KeyestudioMiniCarRobot
    }

    // ---------------- Headlights ----------------

    /**
     * Set one or both headlights to a color
     * @param side which headlight
     * @param rgb the color
     */
    //% blockId=minicar_set_headlight
    //% block="set $side headlight to $rgb"
    //% rgb.shadow=colorNumberPicker
    //% group="Headlights" weight=100
    export function setHeadlight(side: MiniCarHeadlight, rgb: number) {
        setHeadlightRGB(side, (rgb >> 16) & 0xff, (rgb >> 8) & 0xff, rgb & 0xff)
    }

    /**
     * Set one or both headlights with red, green and blue values
     */
    //% blockId=minicar_set_headlight_rgb
    //% block="set $side headlight red $red green $green blue $blue"
    //% red.min=0 red.max=255 green.min=0 green.max=255 blue.min=0 blue.max=255
    //% inlineInputMode=inline
    //% group="Headlights" weight=90
    export function setHeadlightRGB(side: MiniCarHeadlight, red: number, green: number, blue: number) {
        if (side != MiniCarHeadlight.Right)
            robot.minicarWriteLed(robot.MINICAR_LEFT_LED_REGS, red, green, blue)
        if (side != MiniCarHeadlight.Left)
            robot.minicarWriteLed(robot.MINICAR_RIGHT_LED_REGS, red, green, blue)
    }

    /**
     * Turn both headlights off
     */
    //% blockId=minicar_headlights_off
    //% block="turn headlights off"
    //% group="Headlights" weight=80
    export function headlightsOff() {
        setHeadlightRGB(MiniCarHeadlight.Both, 0, 0, 0)
    }

    // ---------------- Light sensors ----------------

    /**
     * Read a light sensor, 0 (dark) to 1023 (bright)
     */
    //% blockId=minicar_light_level
    //% block="$side light level"
    //% group="Light Sensors" weight=100
    export function lightLevel(side: MiniCarSide): number {
        return side == MiniCarSide.Left
            ? pins.analogReadPin(AnalogPin.P1)
            : pins.analogReadPin(AnalogPin.P0)
    }

    /**
     * Left light level minus right light level.
     * Positive means the light is to the left. Useful for light-seeking robots.
     */
    //% blockId=minicar_light_difference
    //% block="light difference (left - right)"
    //% group="Light Sensors" weight=90
    export function lightDifference(): number {
        return lightLevel(MiniCarSide.Left) - lightLevel(MiniCarSide.Right)
    }

    // ---------------- Line sensors ----------------

    /**
     * Raw reading of a line sensor (0 or 1). Use it to check which value means black.
     */
    //% blockId=minicar_line_raw
    //% block="$side line sensor raw value"
    //% group="Line Sensors" weight=100
    export function lineRaw(side: MiniCarSide): number {
        return pins.digitalReadPin(side == MiniCarSide.Left ? DigitalPin.P12 : DigitalPin.P13)
    }

    // ---------------- Servo ----------------

    /**
     * Turn the servo on P2 to an angle
     */
    //% blockId=minicar_servo_angle
    //% block="set servo angle to $angle °"
    //% angle.min=0 angle.max=180 angle.defl=90
    //% angle.shadow=protractorPicker
    //% group="Servo" weight=100
    export function setServoAngle(angle: number) {
        pins.servoWritePin(AnalogPin.P2, Math.clamp(0, 180, angle))
    }

    // ---------------- Setup ----------------

    /**
     * Swap which motor is left and which is right
     */
    //% blockId=minicar_swap_motors
    //% block="swap left and right motors $swap"
    //% swap.shadow=toggleOnOff
    //% group="Setup" weight=100 advanced=true
    export function swapMotors(swap: boolean) {
        car().swapMotors = swap
    }

    /**
     * Reverse the direction of one motor if a wheel spins backward
     */
    //% blockId=minicar_reverse_motor
    //% block="reverse $side motor $reverse"
    //% reverse.shadow=toggleOnOff
    //% group="Setup" weight=90 advanced=true
    export function reverseMotor(side: MiniCarSide, reverse: boolean) {
        if (side == MiniCarSide.Left) car().reverseLeft = reverse
        else car().reverseRight = reverse
    }

    /**
     * Set the lowest motor power that still moves the wheels (0-255).
     * Raise it if the car hums but does not move at low speeds.
     */
    //% blockId=minicar_min_power
    //% block="set minimum motor power to $pwm"
    //% pwm.min=0 pwm.max=200 pwm.defl=60
    //% group="Setup" weight=80 advanced=true
    export function setMinimumPower(pwm: number) {
        car().minPwm = pwm
    }

    /**
     * Choose which raw value the line sensors give over a black line
     */
    //% blockId=minicar_line_polarity
    //% block="line sensors read black as $value"
    //% group="Setup" weight=70 advanced=true
    export function setLineSensorPolarity(value: MiniCarLinePolarity) {
        car().lines.lineHigh = value == MiniCarLinePolarity.High
    }
}
