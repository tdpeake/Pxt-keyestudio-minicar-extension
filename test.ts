robot.keyestudioMiniCar.start()
minicar.setLineSensorPolarity(MiniCarLinePolarity.High)
minicar.setMinimumPower(60)
minicar.setHeadlight(MiniCarHeadlight.Left, 0xff0000)
minicar.setHeadlight(MiniCarHeadlight.Right, 0x00ff00)
minicar.setServoAngle(90)
input.onButtonPressed(Button.A, function () {
    robot.motorTank(50, 50, 1000)
    robot.motorStop()
})
input.onButtonPressed(Button.B, function () {
    // follow the light
    const diff = minicar.lightDifference()
    robot.motorSteer(Math.clamp(-100, 100, diff / 4), 40, 500)
    robot.motorStop()
})
basic.forever(function () {
    if (robot.obstacleDistance() < 10) {
        robot.motorStop()
        minicar.headlightsOff()
    }
    serial.writeValue("L", minicar.lineRaw(MiniCarSide.Left))
})
minicar.driveWithIrRemote(60)
minicar.onIrButton(MiniCarIrButton.Number_1, MiniCarIrAction.Pressed, function () {
    minicar.setHeadlight(MiniCarHeadlight.Both, 0x0000ff)
})
minicar.onIrButton(MiniCarIrButton.Any, MiniCarIrAction.Pressed, function () {
    basic.showNumber(minicar.irButton())
})
if (minicar.irButton() == minicar.irButtonCode(MiniCarIrButton.Star)) {
    minicar.headlightsOff()
}
