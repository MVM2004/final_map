
const net = require('net');
const exec = require('child_process').exec;

function checkPort(port) {
    return new Promise((resolve) => {
        const server = net.createServer();
        server.once('error', (err) => {
            if (err.code === 'EADDRINUSE') {
                resolve(true); // Port is in use
            } else {
                resolve(false);
            }
        });
        server.once('listening', () => {
            server.close();
            resolve(false);
        });
        server.listen(port);
    });
}

async function killPortAndStart(port) {
    const isBusy = await checkPort(port);
    if (isBusy) {
        console.log(`Port ${port} is busy. Killing process...`);
        exec(`netstat -ano | findstr :${port}`, (err, stdout) => {
            if (stdout) {
                const pid = stdout.trim().split(/\s+/).pop();
                if (pid) {
                    exec(`taskkill /F /PID ${pid}`, () => {
                        console.log(`Killed PID ${pid}`);
                        setTimeout(() => console.log('Ready to start.'), 1000);
                    });
                }
            }
        });
    } else {
        console.log(`Port ${port} is free.`);
    }
}

killPortAndStart(3002);
