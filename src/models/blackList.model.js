const mongoose = require('mongoose')

const tokenBlackListSchema = new mongoose.Schema({
token:{
    type: String,
    required: [true, "Token is requried for blacklist"],
    unique:[true, "Token is already blacklisted"]
},
blacklistedAt:{
    type: Date,
    default: Date.now,
    immutable: true
}
},{
    timestamps: true
})

tokenBlackListSchema.index({blacklistedAt:1},{
    expireAfterSeconds: 60 * 60 * 24 *3 
})

const tokenBlackListModel = mongoose.model('tokenBlackList',tokenBlackListSchema)

module.exports = tokenBlackListModel
