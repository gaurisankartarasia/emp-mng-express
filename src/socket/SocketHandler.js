// // This Map will store which user is connected to which socket
// // Map<userId, socketId>
// const onlineUsers = new Map();

// export const handleSocketConnections = (io) => {
//     // Middleware to authenticate users on connection
//     io.use((socket, next) => {
//         // Here, you would verify the JWT token sent from the client
//         // For simplicity, we'll assume the user ID is sent in auth data
//         const userId = socket.handshake.auth.userId;
//         if (!userId) {
//             return next(new Error("Invalid user ID"));
//         }
//         socket.userId = userId;
//         next();
//     });

//     io.on('connection', (socket) => {
//         console.log(`User connected: ${socket.userId} with socket ID: ${socket.id}`);
        
//         // Add user to our online list
//         onlineUsers.set(socket.userId, socket.id);

//         socket.on('sendMessage', ({ receiverId, content }) => {
//             const receiverSocketId = onlineUsers.get(receiverId);
            
//             // The message object to be saved and sent
//             const message = {
//                 sender_id: socket.userId,
//                 receiver_id: receiverId,
//                 content,
//                 created_at: new Date()
//             };
            
//             // TODO: Save the message to the database here (we'll add this later)
//             // Message.create(message);

//             // If the receiver is online, send the message to them in real-time
//             if (receiverSocketId) {
//                 io.to(receiverSocketId).emit('receiveMessage', message);
//             }
//         });
        
//         socket.on('disconnect', () => {
//             console.log(`User disconnected: ${socket.userId}`);
//             onlineUsers.delete(socket.userId);
//         });
//     });
// };


import { models } from '../models/index.js'; // 1. Import your Sequelize models
const { Message, Employee } = models; // Destructure the Message model

const onlineUsers = new Map();

export const handleSocketConnections = (io) => {
    io.use((socket, next) => {
        const userId = parseInt(socket.handshake.auth.userId, 10); // Ensure userId is a number
        if (!userId) {
            return next(new Error("Invalid user ID"));
        }
        socket.userId = userId;
        next();
    });

    io.on('connection', (socket) => {
        console.log(`User connected: ${socket.userId} with socket ID: ${socket.id}`);
        onlineUsers.set(socket.userId, socket.id);

        socket.on('sendMessage', async ({ receiverId, content }) => { // 2. Make this function async
            const receiverSocketId = onlineUsers.get(receiverId);
            
            try {
                // 3. Save the message to the database
                const newMessage = await Message.create({
                    sender_id: socket.userId,
                    receiver_id: receiverId,
                    content: content,
                    is_read: !!receiverSocketId // Mark as read if the user is online
                });

                // If the receiver is online, send the new message to them in real-time
                if (receiverSocketId) {
                    // It's helpful to include sender info for notifications
                    const sender = await Employee.findByPk(socket.userId, { attributes: ['id', 'name'] });
                    
                    io.to(receiverSocketId).emit('receiveMessage', {
                        ...newMessage.toJSON(),
                        sender_name: sender ? sender.name : 'A user'
                    });
                }
            } catch (error) {
                console.error('Error saving or sending message:', error);
            }
        });
        
        socket.on('disconnect', () => {
            console.log(`User disconnected: ${socket.userId}`);
            onlineUsers.delete(socket.userId);
        });
    });
};