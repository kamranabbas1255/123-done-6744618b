import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function CommentSection({ taskId, projectId }) {
    const [newComment, setNewComment] = useState('');
    const queryClient = useQueryClient();

    const { data: comments, isLoading } = useQuery({
        queryKey: ['comments', taskId || projectId],
        queryFn: async () => {
            const filter = taskId ? { task_id: taskId } : { project_id: projectId };
            const res = await base44.entities.Comment.filter(filter);
            return res.sort((a, b) => new Date(a.created_date) - new Date(b.created_date));
        },
        refetchInterval: 5000, // Poll for real-time-ish updates
    });

    const createCommentMutation = useMutation({
        mutationFn: async (content) => {
            const user = await base44.auth.me();
            const commentData = {
                content,
                author_email: user.email,
                author_name: user.full_name || user.email,
                ...(taskId && { task_id: taskId }),
                ...(projectId && { project_id: projectId }),
            };
            return base44.entities.Comment.create(commentData);
        },
        onSuccess: () => {
            setNewComment('');
            queryClient.invalidateQueries(['comments', taskId || projectId]);
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (newComment.trim()) {
            createCommentMutation.mutate(newComment);
        }
    };

    return (
        <div className="flex flex-col h-[300px] border rounded-lg bg-background">
            <div className="p-3 border-b bg-muted/20">
                <h4 className="text-sm font-semibold">Team Comments</h4>
            </div>
            <ScrollArea className="flex-1 p-4">
                <div className="space-y-4">
                    {isLoading && <p className="text-sm text-muted-foreground text-center">Loading comments...</p>}
                    {!isLoading && comments?.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center italic">No comments yet. Start the conversation!</p>
                    )}
                    {comments?.map((comment) => (
                        <div key={comment.id} className="flex gap-3">
                            <Avatar className="h-8 w-8">
                                <AvatarFallback>{comment.author_name?.substring(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 space-y-1">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">{comment.author_name}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {formatDistanceToNow(new Date(comment.created_date), { addSuffix: true })}
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground bg-muted/50 p-2 rounded-md">
                                    {comment.content}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </ScrollArea>
            <div className="p-3 border-t">
                <form onSubmit={handleSubmit} className="flex gap-2">
                    <Input 
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Write a comment..."
                        className="flex-1"
                        disabled={createCommentMutation.isPending}
                    />
                    <Button type="submit" size="icon" disabled={createCommentMutation.isPending || !newComment.trim()}>
                        <Send className="h-4 w-4" />
                    </Button>
                </form>
            </div>
        </div>
    );
}