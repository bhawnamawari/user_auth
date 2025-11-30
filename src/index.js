import DBconnection from "./db/db.js";
import { app } from "./app.js"

import dotenv from "dotenv"

dotenv.config({
    path: "./.env"
})

DBconnection()
    .then(() => {
        app.listen(process.env.PORT || 4000, () => {
            console.log(`process is running on port ${process.env.PORT}`);

        })
    })
    .catch((err) => {
        console.log("DB CONNECTION FAIL !!", err);

    })

