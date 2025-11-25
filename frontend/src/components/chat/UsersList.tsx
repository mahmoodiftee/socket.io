import { motion } from 'framer-motion';
import { Users } from 'lucide-react';

interface UsersListProps {
  users: string[];
}

const UsersList = ({ users }: UsersListProps) => {
  return (
    <div className="flex-1 overflow-y-auto p-4">
      <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
        <Users className="w-4 h-4" />
        Online ({users.length})
      </h3>
      <div className="space-y-2">
        {users.length === 0 ? (
          <p className="text-xs text-muted-foreground/50 text-center py-4">
            No users online
          </p>
        ) : (
          users.map((user, idx) => (
            <motion.div
              key={user}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="relative">
                <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center text-xs font-medium text-primary-foreground">
                  {user.charAt(0).toUpperCase()}
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-online rounded-full border-2 border-card" />
              </div>
              <span className="text-sm text-foreground">{user}</span>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
};

export default UsersList;
