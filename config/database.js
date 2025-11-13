const mongoose = require('mongoose');

// MongoDB connection
const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/tryhier-ai';
        
        const conn = await mongoose.connect(mongoURI, {
            // Mongoose 6+ ไม่ต้องใช้ useNewUrlParser และ useUnifiedTopology แล้ว
        });

        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        // ใน production อาจจะต้องการ exit process
        // process.exit(1);
        throw error;
    }
};

// Handle connection events
mongoose.connection.on('disconnected', () => {
    console.log('MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
    console.error('MongoDB error:', err);
});

module.exports = connectDB;

