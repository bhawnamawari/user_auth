import { ApiResponce } from "../utils/ApiResponce.js";

import { asyncHandler } from "../utils/asyncHandler.js";

import { uploadOnCloudinary } from "../utils/cloudinary.js";

import { User } from "../model/user.model.js";

import { ApiError } from "../utils/ApiError.js"

import jwt from "jsonwebtoken"

const generateAccessAndRefreshToken = async (userId) => {
    try {
        //console.log(userId);

        const user = await User.findById(userId)
        //console.log(user);

        const accessToken = user.generateAccessToken()
        //console.log(accessToken);

        const refreshToken = user.generateRefreshToken()

        //saving refresh token into database
        user.refreshToken = refreshToken
        await user.save({ validateBeforeSave: false })

        return { accessToken, refreshToken }
    } catch (error) {
        throw new ApiError(500, "somthing went wrong while generating refresh and access token")
    }
}

const regesterUser = asyncHandler(async (req, res) => {
    //getting user information
    //validation
    //check if email is present or not in database(if present so throw an error user alrady exist)
    //check for images,check for avatat
    //upload to cloudinary,avatar
    //create user object - creat entry in db
    //remove password and refresh token from response
    //check for user creation
    //return res


    //getting user information from the req.body it dose not include files such as avatar or cover image
    const { username, email, phone, password, age } = req.body


    // appling validation 
    if ([username, email, phone, password, age].some((field) => field?.trim() === ""))
    //some(requires call back) is applied on the array which checks every elements(or field) in the array if any element is emtpty it throws the error
    {
        throw new ApiError(400, "all fields are required")
    }

    //checking user alredy exist or not 
    const existedUser = await User.findOne({
        $or: [{ username }, { email }]
    })

    //if user exist throws an error
    if (existedUser) {
        throw new ApiError(409, "user with email or user name alredy exist");
    }

    //    req.files was the function given by the middleware 
    //?.avatar[0] provide the path of the file and then using .path we access the path
    //console.log(req.files)
    const photoLocalPath = req.files?.photo[0]?.path;

    // checking avatar is present or not
    if (!photoLocalPath) {
        throw new ApiError(400, "avatar is required")
    }

    //uploading avatat and coverimage on cloudinary
    const photo = await uploadOnCloudinary(photoLocalPath)

    if (!photo) {
        throw new ApiError(400, "avatar is required")
    }

    const user = await User.create({
        age,
        phone,
        photo: photo.url,
        email,
        password,
        username: username.toLowerCase(),
    })

    // if user not created throw an error
    if (!user) {
        throw new ApiError(403, "user Not created")
    }
    //remove password and refresh token from the user detail before showing data to the user
    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering the user")
    }

    return res.status(201).json(
        new ApiResponce(200, createdUser, "user regestered successfully")
    )


})

const loginUser = asyncHandler(async (req, res) => {

    const { email, username, password } = req.body

    //validating username or email is qiven or not
    if (!(username || email)) {
        throw new ApiError(400, "username or email is required")
    }
    //finding data from the database
    const user = await User.findOne({
        $or: [{ username }, { email }]
    })

    //validating data comming from the database
    if (!user) {
        throw new ApiError(404, "user does not exist")
    }
    //validating password using method isPasswordCorrect from user.model.js
    const isPasswordVaild = await user.isPasswordCorrect(password)

    //password checking
    if (!isPasswordVaild) {
        throw new ApiError(401, "invalid credentials")
    }

    //as similar as req.body accessing access and refresh token from the method and passing id 
    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(user._id)

    //now we have loggedin user without password and refresh token field
    const loggedInUser = await User.findById(user._id)
        .select("-password -refreshToken")

    //send cookies option
    const option = {
        httpOnly: true,
        secure: true
    }
    //seting cookies 
    return res
        .status(200)
        .cookie("accessToken", accessToken, option)
        .cookie("refreshToken", refreshToken, option)
        .json(
            new ApiResponce(
                200,
                {
                    user: loggedInUser, accessToken, refreshToken
                },
                "User logged In Successfully"
            )
        )

})

const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1
            }

        },
        {
            new: true
        }
    )

    const option = {
        httpOnly: true,
        secure: true
    }

    return res.status(200)
        .clearCookie("accessToken", option)
        .clearCookie("refreshToken", option)
        .json(new ApiResponce(200, {}, "user logged out"))
})

//changing current password
const changeCurrentPassword = asyncHandler(async (req, res) => {
    const { oldPassword, newPassword } = req.body
    const user = await User.findById(req.user?._id)
    console.log("user:", user);


    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)

    if (!isPasswordCorrect) {
        throw new ApiError(400, "Invalid old password")
    }

    user.password = newPassword
    await user.save({ validateBeforeSave: false })

    return res
        .status(200)
        .json(
            new ApiResponce(200, {}, "password changed sucessfully")
        )

})

//getting current user
const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new ApiResponce(200, req.user, "current user fetched sucessfully"))
})

//updating user details
const updateAccountDetail = asyncHandler(async (req, res) => {
    const { username, email, phone, age } = req.body
    if (!(username || email || phone || age)) {
        throw new ApiError(400, "all fields are required")
    }

    const user = await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                username,
                email,
                phone,
                age
            }
        },
        { new: true }
    ).select("-password")

    return res
        .status(200)
        .json(new ApiResponce(200, user, "account details updated sucessfully"))
})

//file update avatar
const updateUserPhoto = asyncHandler(async (req, res) => {
    const photoLocalPath = req.file?.path

    if (!photoLocalPath) {
        new ApiError(400, "avatar is missing")
    }

    const photo = await uploadOnCloudinary(photoLocalPath)

    if (!photo.url) {
        new ApiError(400, "Error while uploading on photo")
    }

    await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set: {
                photo: photo.url
            }
        }, {
        new: true
    }
    ).select("-password")

    return res
        .status(200)
        .json(new ApiResponce(200, photo, "photo image updated sucessfully"))

})




export {
    regesterUser,
    loginUser,
    logoutUser,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetail,
    updateUserPhoto,

}
