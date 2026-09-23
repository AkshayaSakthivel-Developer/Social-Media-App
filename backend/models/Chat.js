const mongoose = require("mongoose");

const chatSchema = mongoose.Schema(
    {
        users:[
            {
                type: mongoose.Schema.Types.ObjectId,
                ref:'User',
            }
        ],
        messages:[
            {
                sender:{
                    type: mongoose.Schema.Types.ObjectId,
                    ref:'User'
                },
                content:{
                    type:String,
                    required:true
                },
                timestamp:{
                    type:Date,
                    default:Date.now
                }
            }
        ]
    },
    {
        timestamp:true
    }
);

const Chat = mongoose.model('Chat',chatSchema);

module.exports=Chat