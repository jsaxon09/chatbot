import { Router, type IRouter } from "express";
import healthRouter from "./health";
import openaiRouter from "./openai/index";
import charactersRouter from "./characters";

const router: IRouter = Router();

router.use(healthRouter);
router.use(openaiRouter);
router.use(charactersRouter);

export default router;
