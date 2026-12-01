import { motion } from "motion/react";
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import axios from "axios";
import { MessagePartPrimitive, TextMessagePartProvider } from "@assistant-ui/react";
import { MarkdownTextPrimitive } from "@assistant-ui/react-markdown";
import remarkGfm from "remark-gfm";
import "./style/aui.css";
import { LoaderCircle, Maximize2, Play } from "lucide-react";

type AiResponse = {
    status: boolean;
    content?: {
        type: string;
        content: string;
    };
    message?: string;
};

type Content = {
    type: string;
    content: {
        type: string;
        content: string | undefined;
    };
    successStatus: boolean;
};

const AIChatBox = () => {
    const [chatBoxOpen, setChatBoxOpen] = useState(false);
    const [chatBoxMaximized, setChatBoxMaximized] = useState(false);
    const [chatBoxFirstOpen, setChatBoxFirstOpen] = useState(false);
    const [prompt, setPrompt] = useState("");
    const [content, setContent] = useState<Content[]>([]);
    const [writing, setWriting] = useState(false);

    const chatRef = useRef<HTMLDivElement>(null);
    const textInputRef = useRef<HTMLInputElement>(null);

    const handleChangePrompt = (e: ChangeEvent<HTMLInputElement>) => setPrompt(e.target.value);

    const toggleChatBox = () => {
        setChatBoxOpen(!chatBoxOpen);
        if (!chatBoxFirstOpen) setChatBoxFirstOpen(true);
    };
    const toggleMaximizeChatBox = () => {
        setChatBoxMaximized(!chatBoxMaximized);
    };

    const sendPrompt = async (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key !== "Enter" || writing) return;

        const message = prompt.trim();
        if (!message) return;

        setPrompt("");
        setContent((content) => [...content, { type: "user", content: { type: "text_message", content: message }, successStatus: true }]);
        setWriting(true);

        try {
            const response = await axios.post(import.meta.env.VITE_API_URL + "/chat", { prompt: message });
            const data: AiResponse = await response.data;

            setContent((content) => [
                ...content,
                {
                    type: "assistant",
                    content: { type: data.content?.type || "text_response", content: data.status ? data.content?.content : data.message },
                    successStatus: data.status,
                },
            ]);
            chatRef.current?.lastElementChild?.scrollIntoView({ behavior: "smooth" });
            setWriting(false);
            textInputRef.current?.focus();
        } catch (err) {
            console.log(err);
        }
    };

    useEffect(() => {
        chatRef.current?.lastElementChild?.scrollIntoView({ behavior: "smooth" });

        const viewport = chatRef.current;

        if (!viewport) return;

        const observer = new MutationObserver(() => {
            viewport.scrollTop = viewport.scrollHeight;
        });

        observer.observe(viewport, {
            childList: true,
            subtree: true,
            characterData: true,
        });

        return () => observer.disconnect();
    }, [content]);

    return (
        <div
            className={`
            fixed flex flex-col ${chatBoxOpen ? (chatBoxMaximized ? "top-0 left-0 w-full h-full xl:h-[93%] xl:w-[97%]" : "top-0 left-0 w-full h-full xl:h-170 xl:w-1/3") : "h-17 w-45 xl:h-17 xl:w-80 rounded-2xl"}
            shadow-[0_0_20px_-5px]
            shadow-amber-950 xl:top-auto xl:left-auto right-10 bottom-10 bg-black
            xl:rounded-xl z-999 border border-lime-900
            overflow-hidden transition-all duration-200
        `}>
            <div className="p-5 font-mono text-sm xl:text-lg flex justify-between items-center select-none">
                <span>AI Assistant</span>
                <div className="flex gap-x-10">
                    {chatBoxOpen && <Maximize2 className={`cursor-pointer hidden xl:block`} onClick={toggleMaximizeChatBox} />}
                    <Play className={`text-xl ${chatBoxOpen ? "rotate-90" : "rotate-0"} cursor-pointer`} onClick={toggleChatBox} />
                </div>
            </div>
            {chatBoxFirstOpen && (
                <div className="flex flex-col gap-0 flex-2 overflow-y-auto px-10 py-5 font-monaco text-electric-green aui" ref={chatRef}>
                    <TextMessagePartProvider text="**Welcome!**" isRunning={true}>
                        <MarkdownTextPrimitive smooth={{ drainMs: 500, maxCharIntervalMs: 50, maxCharsPerFrame: 2 }} remarkPlugins={[remarkGfm]} />
                    </TextMessagePartProvider>
                    <TextMessagePartProvider
                        text="_The AI assistant_ **[Echo]** _is designed to provide additional information about Ioane Natroshvili and perform various tasks, such as generating images._"
                        isRunning={true}>
                        <MarkdownTextPrimitive smooth={{ drainMs: 500, maxCharIntervalMs: 50, maxCharsPerFrame: 2 }} remarkPlugins={[remarkGfm]} />
                    </TextMessagePartProvider>
                    <TextMessagePartProvider text="**example:** _generate image of beautiful mountains_" isRunning={true}>
                        <MarkdownTextPrimitive smooth={{ drainMs: 500, maxCharIntervalMs: 50, maxCharsPerFrame: 2 }} remarkPlugins={[remarkGfm]} />
                    </TextMessagePartProvider>
                    {content.map((c, i) => {
                        console.log(c);

                        if (c.content.type === "image_response") {
                            return (
                                <TextMessagePartProvider key={i} text={c.content.content || ""} isRunning={true}>
                                    <MessagePartPrimitive.Image
                                        src={`https://pub-d85da9c9c4834c3c8f6d445aa393754b.r2.dev/${c.content.content}`}
                                        width={768}
                                        height={768}
                                        alt={c.content.content}
                                        className="rounded-lg"
                                    />
                                </TextMessagePartProvider>
                            );
                        } else {
                            return (
                                <TextMessagePartProvider key={i} text={c.content.content || ""} isRunning={c.type !== "user"}>
                                    <MarkdownTextPrimitive
                                        smooth={{ drainMs: 500, maxCharIntervalMs: 50, maxCharsPerFrame: 2 }}
                                        remarkPlugins={[remarkGfm]}
                                        className={`p-5 ${c.type === "user" ? "ml-auto" : ""} ${!c.successStatus ? "text-red-400" : ""} ${chatBoxMaximized ? "max-w-[50%]" : ""}`}
                                    />
                                </TextMessagePartProvider>
                            );
                        }
                    })}
                </div>
            )}
            <div className="px-10 py-5 font-mono text-electric-green border-0 border-t border-lime-900 shadow-accent-tertiary">
                <motion.div className="flex text-nowrap gap-4 glow-green relative">
                    <span>user_prompt:</span>
                    <input
                        type="text"
                        className="outline-none w-full"
                        ref={textInputRef}
                        value={prompt}
                        onChange={handleChangePrompt}
                        onKeyDown={sendPrompt}
                        disabled={writing}
                    />
                    {writing && (
                        <div className="animate-spin">
                            <LoaderCircle />
                        </div>
                    )}
                </motion.div>
            </div>
        </div>
    );
};

export default AIChatBox;
