const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dns = require('dns');

// DNS bypass setting (Local internet block ko todne ke liye)
dns.setDefaultResultOrder('ipv4first');

const app = express();
app.use(cors());
app.use(express.json());

// Aapki standard string jise hum upar wale DNS bypass se chalayenge
const MONGO_URI = "mongodb+srv://securejobportal_db_user:qbH1HMqso8M1ex1v@gigstar.itjueh2.mongodb.net/gigstar?retryWrites=true&w=majority&appName=GigStar";

mongoose.connect(MONGO_URI)
    .then(() => console.log("🔥 GigStar Database Connected Successfully!"))
    .catch((err) => console.log("❌ DB Connection Error: ", err.message));

app.get('/', (req, res) => {
    res.send("GigStar Backend is Running...");
});

app.listen(5000, () => {
    console.log("🚀 Server running on port 5000");
});