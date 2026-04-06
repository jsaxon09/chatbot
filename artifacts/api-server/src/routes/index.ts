import { Router, type IRouter } from "express";
import healthRouter from "./health";
import openaiRouter from "./openai/index";
import charactersRouter from "./characters";
import imagesRouter from "./images";
import customCharactersRouter from "./customCharacters";

const router: IRouter = Router();

router.use(healthRouter);
router.use(openaiRouter);
router.use(charactersRouter);
router.use(customCharactersRouter);
router.use(imagesRouter);

export default router;
