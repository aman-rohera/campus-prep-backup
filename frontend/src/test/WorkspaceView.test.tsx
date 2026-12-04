import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { WorkspaceView } from '@/features/workspace/WorkspaceView';
import { AuthProvider } from '@/context/AuthContext';
import { apiClient } from '@/lib/api/client';

vi.spyOn(apiClient, 'getWorkspaceTasks').mockResolvedValue([]);
vi.spyOn(apiClient, 'getBookmarks').mockResolvedValue([]);
vi.spyOn(apiClient, 'createPreparationTask').mockImplementation(async (task) => ({
  id: 'task-new-1',
  userId: '1',
  title: task.title,
  isCompleted: false,
  targetDate: task.targetDate,
  companyName: task.companyName,
  createdAt: '2026-01-10T10:00:00Z',
}));

describe('WorkspaceView Component', () => {
  it('renders personal preparation checklist and supports adding tasks', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({user: {id: '1', role: 'VERIFIED_CONTRIBUTOR'}, csrfToken: 'test'})));

    render(
      <AuthProvider>
        <BrowserRouter>
          <WorkspaceView />
        </BrowserRouter>
      </AuthProvider>
    );

    // Verify workspace title and privacy badge
    expect(await screen.findByText('Personal Placement Workspace')).toBeInTheDocument();
    expect(screen.getByText('Preparation Tasks')).toBeInTheDocument();

    // Find input and add task
    const input = screen.getByPlaceholderText(/Add a new preparation task/i);
    const addBtn = screen.getByRole('button', { name: /Add Task/i });

    fireEvent.change(input, { target: { value: 'Revise Segment Trees for OA' } });
    fireEvent.click(addBtn);

    expect(await screen.findByText('Revise Segment Trees for OA')).toBeInTheDocument();
  });
});
