import mongoose from "mongoose";

const DBconnection = (async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log(`\n DB connected successfully !!`);

    } catch (error) {
        console.error("connection failed", error);
        process.exit(1);

    }
})

export default DBconnection