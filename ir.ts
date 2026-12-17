// IR remote support for the Keyestudio Mini Car (receiver on P16).
// NEC decoder adapted from MakerBit IR Receiver
// (https://github.com/1010Technologies/pxt-makerbit-ir-receiver),
// MIT License, Copyright (c) 2019 Roger Wagner.

enum MiniCarIrButton {
    //% block="any"
    Any = -1,
    //% block="▲"
    Up = 0x62,
    //% block=" "
    Unused_2 = -2,
    //% block="◀"
    Left = 0x22,
    //% block="OK"
    Ok = 0x02,
    //% block="▶"
    Right = 0xc2,
    //% block=" "
    Unused_3 = -3,
    //% block="▼"
    Down = 0xa8,
    //% block=" "
    Unused_4 = -4,
    //% block="1"
    Number_1 = 0x68,
    //% block="2"
    Number_2 = 0x98,
    //% block="3"
    Number_3 = 0xb0,
    //% block="4"
    Number_4 = 0x30,
    //% block="5"
    Number_5 = 0x18,
    //% block="6"
    Number_6 = 0x7a,
    //% block="7"
    Number_7 = 0x10,
    //% block="8"
    Number_8 = 0x38,
    //% block="9"
    Number_9 = 0x5a,
    //% block="*"
    Star = 0x42,
    //% block="0"
    Number_0 = 0x4a,
    //% block="#"
    Hash = 0x52
}

enum MiniCarIrAction {
    //% block="pressed"
    Pressed = 0,
    //% block="released"
    Released = 1
}

namespace minicar {
    const IR_PIN = DigitalPin.P16
    const IR_REPEAT = 256
    const IR_INCOMPLETE = 257
    const IR_DATAGRAM = 258
    const REPEAT_TIMEOUT_MS = 120

    class IrHandler {
        constructor(public button: number, public handler: () => void) { }
    }

    let irStarted = false
    let bitsReceived = 0
    let hiword = 0
    let loword = 0
    let addressBits = 0
    let commandBits = 0
    let hasNewDatagram = false
    let activeCommand = -1
    let repeatTimeout = 0
    let pressedHandlers: IrHandler[] = []
    let releasedHandlers: IrHandler[] = []

    function appendBit(bit: number): number {
        bitsReceived += 1
        if (bitsReceived <= 8) {
            hiword = (hiword << 1) + bit
            if (bit === 1) {
                // Keyestudio address byte is 0, so a 1 here means we missed
                // leading bits; resync on the inverted address byte
                bitsReceived = 9
                hiword = 1
            }
        } else if (bitsReceived <= 16) {
            hiword = (hiword << 1) + bit
        } else if (bitsReceived <= 32) {
            loword = (loword << 1) + bit
        }
        if (bitsReceived === 32) {
            addressBits = hiword & 0xffff
            commandBits = loword & 0xffff
            return IR_DATAGRAM
        }
        return IR_INCOMPLETE
    }

    function decode(markAndSpace: number): number {
        if (markAndSpace < 1600) return appendBit(0)
        if (markAndSpace < 2700) return appendBit(1)
        bitsReceived = 0
        if (markAndSpace < 12500) return IR_REPEAT
        return IR_INCOMPLETE // start burst or noise
    }

    function runHandlers(list: IrHandler[], command: number) {
        for (const h of list) {
            if (h.button === command || h.button === MiniCarIrButton.Any) {
                const fn = h.handler
                control.runInParallel(fn)
            }
        }
    }

    function handleIrEvent(irEvent: number) {
        repeatTimeout = input.runningTime() + REPEAT_TIMEOUT_MS
        if (irEvent !== IR_DATAGRAM) return
        hasNewDatagram = true
        const newCommand = commandBits >> 8
        if (newCommand !== activeCommand) {
            if (activeCommand >= 0) runHandlers(releasedHandlers, activeCommand)
            runHandlers(pressedHandlers, newCommand)
            activeCommand = newCommand
        }
    }

    function startIr() {
        if (irStarted) return
        irStarted = true
        pins.setPull(IR_PIN, PinPullMode.PullNone)
        let mark = 0
        // pulse levels are inverted, see microsoft/pxt-microbit#1416
        pins.onPulsed(IR_PIN, PulseValue.Low, () => {
            mark = pins.pulseDuration()
        })
        pins.onPulsed(IR_PIN, PulseValue.High, () => {
            const status = decode(mark + pins.pulseDuration())
            if (status !== IR_INCOMPLETE) handleIrEvent(status)
        })
        // detect button release: remote stops sending repeat codes
        control.inBackground(() => {
            while (true) {
                if (activeCommand !== -1 && input.runningTime() > repeatTimeout) {
                    const released = activeCommand
                    activeCommand = -1
                    bitsReceived = 0
                    runHandlers(releasedHandlers, released)
                }
                basic.pause(20)
            }
        })
    }

    /**
     * Run code when a remote button is pressed or released
     */
    //% blockId=minicar_on_ir_button
    //% block="on IR button $button $action"
    //% button.fieldEditor="gridpicker"
    //% button.fieldOptions.columns=3
    //% button.fieldOptions.tooltips="false"
    //% group="IR Remote" weight=100
    export function onIrButton(button: MiniCarIrButton, action: MiniCarIrAction, handler: () => void) {
        startIr()
        if (action === MiniCarIrAction.Pressed) pressedHandlers.push(new IrHandler(button, handler))
        else releasedHandlers.push(new IrHandler(button, handler))
    }

    /**
     * Code of the last button pressed, or -1 if none yet
     */
    //% blockId=minicar_ir_button
    //% block="IR button"
    //% group="IR Remote" weight=90
    export function irButton(): number {
        startIr()
        basic.pause(0)
        return addressBits === 0 && commandBits === 0 ? -1 : commandBits >> 8
    }

    /**
     * Code for a remote button, to compare with "IR button"
     */
    //% blockId=minicar_ir_button_code
    //% block="IR button code $button"
    //% button.fieldEditor="gridpicker"
    //% button.fieldOptions.columns=3
    //% button.fieldOptions.tooltips="false"
    //% group="IR Remote" weight=85
    export function irButtonCode(button: MiniCarIrButton): number {
        return button
    }

    /**
     * True if a new IR code arrived since the last check
     */
    //% blockId=minicar_ir_received
    //% block="IR data was received"
    //% group="IR Remote" weight=80
    export function irDataReceived(): boolean {
        startIr()
        basic.pause(0)
        if (hasNewDatagram) {
            hasNewDatagram = false
            return true
        }
        return false
    }

    /**
     * Ready-made remote control: hold the arrows to drive, let go or press OK to stop.
     * Use it once in "on start", after "robot start".
     * @param speed driving speed in percent, eg: 60
     */
    //% blockId=minicar_ir_drive
    //% block="drive with IR remote at speed $speed \\%"
    //% speed.min=20 speed.max=100 speed.defl=60
    //% group="IR Remote" weight=70
    export function driveWithIrRemote(speed: number) {
        const turn = Math.max(30, Math.idiv(speed * 2, 3))
        onIrButton(MiniCarIrButton.Up, MiniCarIrAction.Pressed, () => robot.motorTank(speed, speed))
        onIrButton(MiniCarIrButton.Down, MiniCarIrAction.Pressed, () => robot.motorTank(-speed, -speed))
        onIrButton(MiniCarIrButton.Left, MiniCarIrAction.Pressed, () => robot.motorTank(-turn, turn))
        onIrButton(MiniCarIrButton.Right, MiniCarIrAction.Pressed, () => robot.motorTank(turn, -turn))
        onIrButton(MiniCarIrButton.Ok, MiniCarIrAction.Pressed, () => robot.motorStop())
        onIrButton(MiniCarIrButton.Up, MiniCarIrAction.Released, () => robot.motorStop())
        onIrButton(MiniCarIrButton.Down, MiniCarIrAction.Released, () => robot.motorStop())
        onIrButton(MiniCarIrButton.Left, MiniCarIrAction.Released, () => robot.motorStop())
        onIrButton(MiniCarIrButton.Right, MiniCarIrAction.Released, () => robot.motorStop())
    }
}
