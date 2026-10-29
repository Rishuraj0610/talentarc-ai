import React, { useRef, useState } from "react";
import mammoth from "mammoth";
import { FileUp, CheckCircle2, AlertCircle, Loader2, FileDown } from "lucide-react";

interface FileUploadZoneProps {
  label: string;
  onTextLoaded: (text: string) => void;
  onToast: (msg: string, type: "success" | "error" | "info") => void;
  placeholderText?: string;
}

export default function FileUploadZone({
  label,
  onTextLoaded,
  onToast,
  placeholderText = "Drag & drop a resume or job description here, or click to browse"
}: FileUploadZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const processFile = async (file: File) => {
    if (!file) return;

    const fileExtension = file.name.split(".").pop()?.toLowerCase();
    setIsParsing(true);
    
    try {
      // 1. Support standard text, markdown, json files directly
      if (["txt", "md", "json", "rtf"].includes(fileExtension || "")) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const text = e.target?.result as string;
          if (text) {
            onTextLoaded(text);
            setUploadedFileName(file.name);
            onToast(`Successfully loaded text document: ${file.name}`, "success");
          } else {
            onToast("The uploaded file appears to be empty.", "error");
          }
          setIsParsing(false);
        };
        reader.onerror = () => {
          onToast("Error reading file content.", "error");
          setIsParsing(false);
        };
        reader.readAsText(file);
      } 
      // 2. Support DOCX Word Documents natively on client using mammoth
      else if (fileExtension === "docx") {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          try {
            const result = await mammoth.extractRawText({ arrayBuffer });
            if (result && result.value && result.value.trim().length > 0) {
              onTextLoaded(result.value);
              setUploadedFileName(file.name);
              onToast(`Successfully parsed Word document: ${file.name}`, "success");
            } else {
              onToast("No text content could be extracted from this Word document. Please ensure it has text.", "error");
            }
          } catch (err: any) {
            onToast(`Error extracting text from Word doc: ${err.message}`, "error");
          } finally {
            setIsParsing(false);
          }
        };
        reader.onerror = () => {
          onToast("Error loading file binary array buffer.", "error");
          setIsParsing(false);
        };
        reader.readAsArrayBuffer(file);
      } 
      // 3. Support PDF files and image formats using Gemini Native Multimodal extraction
      else if (fileExtension === "pdf" || ["png", "jpg", "jpeg", "webp"].includes(fileExtension || "")) {
        const reader = new FileReader();
        reader.onload = async (e) => {
          const dataUrl = e.target?.result as string;
          if (!dataUrl) {
            onToast("Failed to read file.", "error");
            setIsParsing(false);
            return;
          }
          const base64Data = dataUrl.split(",")[1];
          const mimeType = file.type || (fileExtension === "pdf" ? "application/pdf" : `image/${fileExtension}`);

          try {
            const res = await fetch("/api/extract-text", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                fileData: base64Data,
                mimeType: mimeType,
                fileName: file.name
              })
            });

            if (!res.ok) {
              const errBody = await res.json().catch(() => ({}));
              throw new Error(errBody.error || `HTTP error ${res.status}`);
            }

            const json = await res.json();
            if (json.success && json.text && json.text.trim().length > 0) {
              onTextLoaded(json.text);
              setUploadedFileName(file.name);
              onToast(`Successfully parsed document using Gemini: ${file.name}`, "success");
            } else {
              throw new Error(json.error || "No readable text returned by the parsing model.");
            }
          } catch (err: any) {
            console.error("Gemini extract-text error:", err);
            onToast(`Failed to parse PDF/Image using Gemini: ${err.message}`, "error");
          } finally {
            setIsParsing(false);
          }
        };
        reader.onerror = () => {
          onToast("Error reading binary document.", "error");
          setIsParsing(false);
        };
        reader.readAsDataURL(file);
      } 
      // 4. Legacy .doc binary file support notification
      else if (fileExtension === "doc") {
        onToast("Legacy OLE binary formats (.doc) are not supported. Please save as a modern .docx or .pdf for instant parsing.", "info");
        setIsParsing(false);
      } 
      // 5. Unsupported formats
      else {
        onToast(`Unsupported file format (.${fileExtension}). Please upload a PDF, DOCX, TXT, or Image file.`, "error");
        setIsParsing(false);
      }
    } catch (globalErr: any) {
      onToast(`Parsing error: ${globalErr.message}`, "error");
      setIsParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (isParsing) return;

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (isParsing) return;
    
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleZoneClick = () => {
    if (isParsing) return;
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".txt,.md,.json,.pdf,.docx,.png,.jpg,.jpeg,.webp"
        onChange={handleChange}
        disabled={isParsing}
      />
      
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={handleZoneClick}
        className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 select-none ${
          isParsing
            ? "border-amber-400 bg-amber-50/10 cursor-wait animate-pulse"
            : isDragActive
            ? "border-indigo-500 bg-indigo-50/50 scale-[1.01]"
            : uploadedFileName
            ? "border-emerald-400 bg-emerald-50/10 hover:bg-emerald-50/20"
            : "border-slate-200 hover:border-slate-300 bg-slate-50/50 hover:bg-slate-50"
        }`}
      >
        <div className="flex flex-col items-center justify-center gap-2">
          {isParsing ? (
            <>
              <Loader2 className="w-6 h-6 text-amber-500 animate-spin" />
              <span className="text-xs font-bold text-slate-700 animate-pulse">
                Extracting textual payloads...
              </span>
              <span className="text-[10px] text-slate-400">
                Parsing structure with Gemini Document Intelligence
              </span>
            </>
          ) : uploadedFileName ? (
            <>
              <div className="p-2 rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-slate-800">
                Attached: {uploadedFileName}
              </span>
              <span className="text-[10px] text-slate-400">
                Click or drag another document to re-attach
              </span>
            </>
          ) : (
            <>
              <div className={`p-3 rounded-full ${isDragActive ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-400"}`}>
                <FileUp className={`w-5 h-5 ${isDragActive ? "animate-bounce" : ""}`} />
              </div>
              <p className="text-xs text-slate-600 font-bold">
                {placeholderText}
              </p>
              <span className="text-[10px] text-slate-400 leading-normal max-w-[320px]">
                Natively extracts text from <strong>PDF, Word (DOCX), Text files, and Images</strong>
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
