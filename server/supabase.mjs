const LEARNER_EMAIL_DOMAIN = 'learners.manciai.local';

export function supabaseConfig(env = process.env) {
  const url = String(env.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const anonKey = String(env.SUPABASE_ANON_KEY || '').trim();
  const serviceRoleKey = String(env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return {
    configured: Boolean(url && anonKey),
    url,
    anonKey,
    serviceRoleKey,
    hasServiceRole: Boolean(serviceRoleKey)
  };
}

export function publicBackendStatus(env = process.env) {
  const config = supabaseConfig(env);
  return {
    mode: config.configured ? 'supabase' : 'local',
    supabase: config.configured,
    url: config.configured ? config.url : null,
    anonKey: config.configured ? config.anonKey : null
  };
}

export function learnerEmail(username) {
  return `${String(username || '').trim().toLowerCase()}@${LEARNER_EMAIL_DOMAIN}`;
}

function headers(config, { service = false, accessToken = '' } = {}) {
  const key = service && config.serviceRoleKey ? config.serviceRoleKey : config.anonKey;
  return {
    apikey: key,
    Authorization: `Bearer ${accessToken || key}`,
    'Content-Type': 'application/json'
  };
}

async function readJson(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error_description || data.msg || data.message || 'Supabase request failed.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function supabaseAuth(config, path, { method = 'POST', body, service = false, accessToken = '', fetchImpl = fetch } = {}) {
  if (!config.configured) {
    const error = new Error('Supabase is not configured.');
    error.status = 503;
    throw error;
  }
  const response = await fetchImpl(`${config.url}/auth/v1/${path}`, {
    method,
    headers: headers(config, { service, accessToken }),
    body: body ? JSON.stringify(body) : undefined
  });
  return readJson(response);
}

export async function supabaseRest(config, path, { method = 'GET', body, service = true, accessToken = '', prefer = '', fetchImpl = fetch } = {}) {
  if (!config.configured) {
    const error = new Error('Supabase is not configured.');
    error.status = 503;
    throw error;
  }
  const response = await fetchImpl(`${config.url}/rest/v1/${path}`, {
    method,
    headers: {
      ...headers(config, { service, accessToken }),
      ...(prefer ? { Prefer: prefer } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (response.status === 204) return null;
  return readJson(response);
}

export async function signUpLearner(config, { username, password, name, grade, role }, fetchImpl = fetch) {
  const email = learnerEmail(username);
  const created = config.hasServiceRole
    ? await supabaseAuth(config, 'admin/users', {
      service: true,
      fetchImpl,
      body: {
        email,
        password,
        email_confirm: true,
        user_metadata: { username, name, grade, role }
      }
    })
    : await supabaseAuth(config, 'signup', {
      fetchImpl,
      body: { email, password, data: { username, name, grade, role } }
    });
  const user = created.user || created;
  if (!user?.id) throw Object.assign(new Error('Supabase did not create the account.'), { status: 502 });
  await supabaseRest(config, 'profiles', {
    method: 'POST',
    fetchImpl,
    prefer: 'resolution=merge-duplicates',
    body: {
      id: user.id,
      username,
      name,
      grade: grade || '',
      role: role === 'parent' ? 'parent' : 'learner'
    }
  });
  return user;
}

export async function signInLearner(config, { username, password }, fetchImpl = fetch) {
  return supabaseAuth(config, 'token?grant_type=password', {
    fetchImpl,
    body: { email: learnerEmail(username), password }
  });
}

export async function upsertProfile(config, profile, fetchImpl = fetch) {
  if (!config.configured || !profile?.id) return null;
  return supabaseRest(config, 'profiles', {
    method: 'POST',
    fetchImpl,
    prefer: 'resolution=merge-duplicates',
    body: profile
  });
}

export async function replaceFollows(config, learnerUuid, sourceIds, fetchImpl = fetch) {
  if (!config.configured || !learnerUuid) return null;
  await supabaseRest(config, `market_follows?learner_id=eq.${encodeURIComponent(learnerUuid)}`, {
    method: 'DELETE',
    fetchImpl
  });
  if (!sourceIds.length) return [];
  return supabaseRest(config, 'market_follows', {
    method: 'POST',
    fetchImpl,
    body: sourceIds.map(source_id => ({ learner_id: learnerUuid, source_id }))
  });
}

export async function writeSocialAction(config, learnerUuid, postId, kind, enabled, fetchImpl = fetch) {
  if (!config.configured || !learnerUuid) return null;
  if (!enabled && kind !== 'share') {
    return supabaseRest(config, `social_actions?learner_id=eq.${encodeURIComponent(learnerUuid)}&post_id=eq.${encodeURIComponent(postId)}&kind=eq.${encodeURIComponent(kind)}`, {
      method: 'DELETE',
      fetchImpl
    });
  }
  return supabaseRest(config, 'social_actions', {
    method: 'POST',
    fetchImpl,
    prefer: 'resolution=merge-duplicates',
    body: { learner_id: learnerUuid, post_id: postId, kind }
  });
}

export async function saveTutorConversation(config, learnerUuid, conversation, fetchImpl = fetch) {
  if (!config.configured || !learnerUuid || !conversation?.id) return null;
  const rows = await supabaseRest(config, 'tutor_conversations', {
    method: 'POST',
    fetchImpl,
    prefer: 'resolution=merge-duplicates,return=representation',
    body: {
      learner_id: learnerUuid,
      title: conversation.title || 'New chat',
      updated_at: new Date(conversation.updatedAt || Date.now()).toISOString()
    }
  });
  return rows;
}
