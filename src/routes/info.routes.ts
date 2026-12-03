import { Router } from "express";

const router = Router();

router.get("/info",(req,res) => {
    res.status(200).json({
        appName:"PocketDNDHelper",
        version:"1.0.0",
        status:"running"
    })
})

export default router;