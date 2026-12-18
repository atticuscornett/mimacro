import avrbro from "../Libraries/avrbro";
const { openSerial, closeSerial, parseHex, reset, flash } = avrbro;

export const flashDevice = async (index) => {
    await electronAPI?.setAsUpdating(index);
    const devices = await electronAPI?.getDevices();
    const device = devices[index];
    if (!device) {
        console.error("Device not found at index:", index);
        return;
    }

    await flashPort(device.path, device.mimacroType, "device");
}

export const flashPort = async (port, type, loopbackType) =>{
    electronAPI?.setTargetFlashPort(port); // Set the target flash port in the main process

    setTimeout(async () => {
        if (type === "Arduino Uno"){
            await flashUno(loopbackType);
        }
    }, 100);
}

export const flashUno = async (loopbackType) => {
    let serial;
    try {
        // Get serial port from electron
        serial = await openSerial({ baudRate: 115200 });
        if (!serial) return; // User canceled the prompt

        // Get the hex file
        const response = await fetch("./firmware/arduino/uno/build/arduino.avr.uno/uno.ino.hex");
        const hexText = await response.text();
        const hexBuffer = parseHex(hexText);

        // Reset board and flash
        await reset(serial);
        const success = await flash(serial, hexBuffer, { boardName: "uno" });

        setTimeout(() => {
            // Loopback flash result
            if (loopbackType === "device"){
                window.electronAPI?.loopbackDeviceFlashResult(Boolean(success));
                electronAPI?.refreshBackgroundDevices();
            }
            else {
                window.electronAPI?.loopbackPortFlashResult(Boolean(success));
            }
            console.log(success ? "Flash complete." : "Flash failed.");
        }, 5000);

    } catch (err) {
        console.error("Flash error:", err);
        setTimeout(() => {
            window.electronAPI?.loopbackFlashResult(false);
        }, 5000);
    } finally {
        if (serial) {
            await closeSerial(serial);
            await serial.port.open({ baudRate: 9600 });
            await new Promise((r) => setTimeout(r, 2000));

            // Send MEMRESET command to the Uno to reset its memory
            const writer = serial.port.writable.getWriter();
            await writer.write(new TextEncoder().encode("MEMRESET\n"));
            writer.releaseLock();

            await serial.port.close();
        }
    }
}