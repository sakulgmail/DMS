import LocalFileUploader from "./LocalFileUploader";

interface FileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadComplete: () => void;
}

export default function FileUploadModal({ isOpen, onClose, onUploadComplete }: FileUploadModalProps) {
  return (
    <LocalFileUploader 
      isOpen={isOpen}
      onClose={onClose}
      onUploadComplete={onUploadComplete}
    />
  );
}
