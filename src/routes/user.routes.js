import { Router } from "express";
import {
    regesterUser,
    loginUser,
    logoutUser,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetail,
    updateUserPhoto,
} from "../controller/user.controller.js";
import { upload } from "../middleware/multer.middleware.js";

import { verifyJWT } from "../middleware/auth.middleware.js";
const router = Router()

router.route("/registration").post(
    upload.fields([
        {
            name: "photo",
            maxCount: 1
        }
    ]),
    regesterUser
)

router.route("/login").post(loginUser)


//secured routs
router.route("/logout").post(verifyJWT, logoutUser)
router.route("/change-password").post(verifyJWT, changeCurrentPassword)
router.route("/current-user").get(verifyJWT, getCurrentUser)
router.route("/update-account").patch(verifyJWT, updateAccountDetail)
router.route("/photo").patch(verifyJWT, upload.single("photo"), updateUserPhoto)



export default router