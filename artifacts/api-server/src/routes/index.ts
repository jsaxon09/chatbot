import { Router, type IRouter } from "express";
import healthRouter from "./health";
import openaiRouter from "./openai/index";
import charactersRouter from "./characters";
import imagesRouter from "./images";

const router: IRouter = Router();

router.use(healthRouter);
router.use(openaiRouter);
router.use(charactersRouter);
router.use(imagesRouter);

export default router;
