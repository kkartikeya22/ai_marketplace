import io from 'socket.io-client';

const overrideStyle = {
    display: 'flex',
    margin: '0 auto',
    height: '24px',
    justifyContent: 'center',
    alignItems: 'center'
};

// Mode configuration
const mode = process.env.NODE_ENV || 'development';

let app_url, api_url, socket;

if (mode === 'production') {
    app_url = 'https://dashboard-ecommerce-two.vercel.app';
    api_url = 'https://api-ecommerce-fos4.onrender.com';
    socket = io(api_url, {
        cors: {
            origin: app_url,
            credentials: true
        }
    });
} else {
    // Development: localhost
    app_url = 'http://localhost:3001';
    api_url = 'http://localhost:5000';
    socket = io(api_url, {
        cors: {
            origin: '*',  // allow all origins locally
            credentials: true
        }
    });
}

export {
    socket,
    app_url,
    api_url,
    overrideStyle
};
