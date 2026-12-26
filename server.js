const dns = require('dns')
dns.setServers(["8.8.8.8", "1.1.1.1"])

require('dotenv').config()
const app = require("./src/app")
const connectDB = require('./src/config/db')


app.listen(3000, ()=>{
 console.log("Server running at port 3000");
})

connectDB()