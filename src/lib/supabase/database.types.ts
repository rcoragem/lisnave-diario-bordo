export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string;
          changed_at: string;
          changed_by: string | null;
          id: string;
          new_data: Json | null;
          old_data: Json | null;
          record_id: string | null;
          table_name: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          changed_at?: string;
          changed_by?: string | null;
          id?: string;
          new_data?: Json | null;
          old_data?: Json | null;
          record_id?: string | null;
          table_name: string;
        };
        Update: {
          action?: string;
          changed_at?: string;
          changed_by?: string | null;
          id?: string;
          new_data?: Json | null;
          old_data?: Json | null;
          record_id?: string | null;
          table_name?: string;
        };
        Relationships: [];
      };
      om_entries: {
        Row: {
          created_at: string;
          created_by_user_id: string | null;
          deleted_at: string | null;
          description: string;
          entry_number: string;
          equipment: string | null;
          id: string;
          implemented_fix: string | null;
          location: string | null;
          organ: string | null;
          photo_paths: string[];
          proposed_fix: string | null;
          sector: string;
          started_at: string;
          status: string;
          technician: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by_user_id?: string | null;
          deleted_at?: string | null;
          description: string;
          entry_number: string;
          equipment?: string | null;
          id?: string;
          implemented_fix?: string | null;
          location?: string | null;
          organ?: string | null;
          photo_paths?: string[];
          proposed_fix?: string | null;
          sector: string;
          started_at: string;
          status: string;
          technician: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by_user_id?: string | null;
          deleted_at?: string | null;
          description?: string;
          entry_number?: string;
          equipment?: string | null;
          id?: string;
          implemented_fix?: string | null;
          location?: string | null;
          organ?: string | null;
          photo_paths?: string[];
          proposed_fix?: string | null;
          sector?: string;
          started_at?: string;
          status?: string;
          technician?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      om_updates: {
        Row: {
          created_at: string;
          created_by_user_id: string | null;
          entry_id: string;
          id: string;
          note: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by_user_id?: string | null;
          entry_id: string;
          id?: string;
          note: string;
          position?: number;
        };
        Update: {
          created_at?: string;
          created_by_user_id?: string | null;
          entry_id?: string;
          id?: string;
          note?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "om_updates_entry_id_fkey";
            columns: ["entry_id"];
            isOneToOne: false;
            referencedRelation: "om_entries";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          name: string | null;
          role: Database["public"]["Enums"]["user_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          name?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          user_id: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          name?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      rs_entries: {
        Row: {
          created_at: string;
          created_by_user_id: string | null;
          deleted_at: string | null;
          description: string;
          entry_number: string;
          equipment: string | null;
          id: string;
          implemented_fix: string | null;
          location: string | null;
          organ: string | null;
          photo_paths: string[];
          proposed_fix: string | null;
          sector: string;
          started_at: string;
          status: string;
          technician: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by_user_id?: string | null;
          deleted_at?: string | null;
          description: string;
          entry_number: string;
          equipment?: string | null;
          id?: string;
          implemented_fix?: string | null;
          location?: string | null;
          organ?: string | null;
          photo_paths?: string[];
          proposed_fix?: string | null;
          sector: string;
          started_at: string;
          status: string;
          technician: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by_user_id?: string | null;
          deleted_at?: string | null;
          description?: string;
          entry_number?: string;
          equipment?: string | null;
          id?: string;
          implemented_fix?: string | null;
          location?: string | null;
          organ?: string | null;
          photo_paths?: string[];
          proposed_fix?: string | null;
          sector?: string;
          started_at?: string;
          status?: string;
          technician?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      rs_updates: {
        Row: {
          created_at: string;
          created_by_user_id: string | null;
          entry_id: string;
          id: string;
          note: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by_user_id?: string | null;
          entry_id: string;
          id?: string;
          note: string;
          position?: number;
        };
        Update: {
          created_at?: string;
          created_by_user_id?: string | null;
          entry_id?: string;
          id?: string;
          note?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "rs_updates_entry_id_fkey";
            columns: ["entry_id"];
            isOneToOne: false;
            referencedRelation: "rs_entries";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          description: string;
          id: string;
          occurred_at: string;
          photo_paths: string[];
          title: string;
          type_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          description?: string;
          id?: string;
          occurred_at?: string;
          photo_paths?: string[];
          title: string;
          type_id: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          description?: string;
          id?: string;
          occurred_at?: string;
          photo_paths?: string[];
          title?: string;
          type_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tasks_type_id_fkey";
            columns: ["type_id"];
            isOneToOne: false;
            referencedRelation: "types";
            referencedColumns: ["id"];
          },
        ];
      };
      types: {
        Row: {
          color: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          color: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          color?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_superadmin: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: {
      user_role: "admin" | "tecnico";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      user_role: ["admin", "tecnico"],
    },
  },
} as const;
