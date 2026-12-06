"use client";

import * as React from "react";
import {
  MoreHorizontal,
  Star,
  Download,
  Share2,
  Pencil,
  FolderInput,
  Trash2,
  RotateCcw,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { FileIcon } from "@/components/ui/file-icon";
import { FileItem } from "@/components/ui/file-row";
import { IconButton } from "@/components/ui/icon-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";

export interface FileCardProps {
  file: FileItem;
  selected?: boolean;
  isTrash?: boolean;
  onSelect?: (selected: boolean) => void;
  onOpen?: (file: FileItem) => void;
  onDownload?: (file: FileItem) => void;
  onShare?: (file: FileItem) => void;
  onRename?: (file: FileItem) => void;
  onToggleStar?: (file: FileItem) => void;
  onMove?: (file: FileItem) => void;
  onDetails?: (file: FileItem) => void;
  onDelete?: (file: FileItem) => void;
  onRestore?: (file: FileItem) => void;
  onPermanentDelete?: (file: FileItem) => void;
  className?: string;
}

export function FileCard({
  file,
  selected = false,
  isTrash = false,
  onSelect,
  onOpen,
  onDownload,
  onShare,
  onRename,
  onToggleStar,
  onMove,
  onDetails,
  onDelete,
  onRestore,
  onPermanentDelete,
  className,
}: FileCardProps) {
  const cardContent = (
    <div
      role="gridcell"
      aria-selected={selected}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !isTrash) onOpen?.(file);
      }}
      onDoubleClick={() => {
        if (!isTrash) onOpen?.(file);
      }}
      className={cn(
        "group relative flex flex-col rounded-[8px] border bg-bg-surface p-2.5 transition-all select-none focus-ring",
        selected
          ? "border-accent bg-accent-subtle/30"
          : "border-border-default hover:border-border-strong hover:bg-bg-subtle/40",
        className
      )}
    >
      {/* Top Header: Checkbox & More Menu */}
      <div className="flex items-center justify-between h-5 mb-2">
        <div
          className={cn(
            "transition-opacity",
            selected
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox
            checked={selected}
            onCheckedChange={(checked) => onSelect?.(Boolean(checked))}
            aria-label={`${file.name} seç`}
          />
        </div>

        <div className="flex items-center gap-1 ml-auto" onClick={(e) => e.stopPropagation()}>
          {file.starred && !isTrash && (
            <Star
              className="h-3 w-3 text-warning fill-warning"
              strokeWidth={1.75}
              aria-label="Yıldızlı"
            />
          )}
          <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <IconButton size="sm" variant="ghost" aria-label="İşlemler">
                  <MoreHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                </IconButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {isTrash ? (
                  <>
                    {onRestore && (
                      <DropdownMenuItem onClick={() => onRestore(file)}>
                        <RotateCcw className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                        Geri yükle
                      </DropdownMenuItem>
                    )}
                    {onPermanentDelete && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem danger onClick={() => onPermanentDelete(file)}>
                          <Trash2 className="h-3.5 w-3.5 mr-2" strokeWidth={1.75} />
                          Kalıcı olarak sil
                        </DropdownMenuItem>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <DropdownMenuItem onClick={() => onOpen?.(file)}>
                      {file.isFolder ? "Aç" : "Önizle"}
                    </DropdownMenuItem>
                    {!file.isFolder && onDownload && (
                      <DropdownMenuItem onClick={() => onDownload(file)}>
                        <Download className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                        İndir
                      </DropdownMenuItem>
                    )}
                    {onShare && (
                      <DropdownMenuItem onClick={() => onShare(file)}>
                        <Share2 className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                        Paylaş
                      </DropdownMenuItem>
                    )}
                    {onToggleStar && (
                      <DropdownMenuItem onClick={() => onToggleStar(file)}>
                        <Star className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                        {file.starred ? "Yıldızı kaldır" : "Yıldızla"}
                      </DropdownMenuItem>
                    )}
                    {onRename && (
                      <DropdownMenuItem onClick={() => onRename(file)}>
                        <Pencil className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                        Yeniden adlandır
                      </DropdownMenuItem>
                    )}
                    {onMove && (
                      <DropdownMenuItem onClick={() => onMove(file)}>
                        <FolderInput className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                        Taşı
                      </DropdownMenuItem>
                    )}
                    {onDetails && (
                      <DropdownMenuItem onClick={() => onDetails(file)}>
                        <Info className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                        Ayrıntılar
                      </DropdownMenuItem>
                    )}
                    {onDelete && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem danger onClick={() => onDelete(file)}>
                          <Trash2 className="h-3.5 w-3.5 mr-2" strokeWidth={1.75} />
                          Çöp kutusuna taşı
                        </DropdownMenuItem>
                      </>
                    )}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Preview / Center Icon Area */}
      <div
        onClick={() => {
          if (!isTrash) onOpen?.(file);
        }}
        className={cn(
          "flex items-center justify-center h-20 rounded-[6px] bg-bg-subtle/50 mb-2.5",
          !isTrash && "cursor-pointer"
        )}
      >
        <FileIcon type={file.type} size="lg" />
      </div>

      {/* Bottom Info: Name & Metadata */}
      <div className="min-w-0">
        <button
          type="button"
          onClick={() => {
            if (!isTrash) onOpen?.(file);
          }}
          className={cn(
            "text-left text-xs font-medium text-text-primary truncate block w-full",
            !isTrash && "hover:underline decoration-border-default cursor-pointer",
            isTrash && "cursor-default text-text-secondary"
          )}
          title={file.name}
        >
          {file.name}
        </button>
        <div className="flex items-center justify-between text-[11px] text-text-tertiary mt-1">
          <span>{file.size || "Klasör"}</span>
          <span>{file.updatedAt}</span>
        </div>
      </div>
    </div>
  );

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{cardContent}</ContextMenuTrigger>
      <ContextMenuContent>
        {isTrash ? (
          <>
            {onRestore && (
              <ContextMenuItem onClick={() => onRestore(file)}>
                <RotateCcw className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Geri yükle
              </ContextMenuItem>
            )}
            {onPermanentDelete && (
              <>
                <ContextMenuSeparator />
                <ContextMenuItem danger onClick={() => onPermanentDelete(file)}>
                  <Trash2 className="h-3.5 w-3.5 mr-2" strokeWidth={1.75} />
                  Kalıcı olarak sil
                </ContextMenuItem>
              </>
            )}
          </>
        ) : (
          <>
            <ContextMenuItem onClick={() => onOpen?.(file)}>
              {file.isFolder ? "Aç" : "Önizle"}
            </ContextMenuItem>
            {!file.isFolder && onDownload && (
              <ContextMenuItem onClick={() => onDownload(file)}>
                <Download className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                İndir
              </ContextMenuItem>
            )}
            {onShare && (
              <ContextMenuItem onClick={() => onShare(file)}>
                <Share2 className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Paylaş
              </ContextMenuItem>
            )}
            {onToggleStar && (
              <ContextMenuItem onClick={() => onToggleStar(file)}>
                <Star className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                {file.starred ? "Yıldızı kaldır" : "Yıldızla"}
              </ContextMenuItem>
            )}
            {onRename && (
              <ContextMenuItem onClick={() => onRename(file)}>
                <Pencil className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Yeniden adlandır
              </ContextMenuItem>
            )}
            {onMove && (
              <ContextMenuItem onClick={() => onMove(file)}>
                <FolderInput className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Taşı
              </ContextMenuItem>
            )}
            {onDetails && (
              <ContextMenuItem onClick={() => onDetails(file)}>
                <Info className="h-3.5 w-3.5 mr-2 text-text-tertiary" strokeWidth={1.75} />
                Ayrıntılar
              </ContextMenuItem>
            )}
            {onDelete && (
              <>
                <ContextMenuSeparator />
                <ContextMenuItem danger onClick={() => onDelete(file)}>
                  <Trash2 className="h-3.5 w-3.5 mr-2" strokeWidth={1.75} />
                  Çöp kutusuna taşı
                </ContextMenuItem>
              </>
            )}
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}
